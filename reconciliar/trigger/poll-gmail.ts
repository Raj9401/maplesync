import { schedules } from "@trigger.dev/sdk/v3";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq } from "drizzle-orm";
import * as schema from "../drizzle/schema";

/**
 * Gmail Polling Job — MapleSync
 *
 * Runs every 5 minutes. For each active email connection:
 * 1. Decrypts OAuth tokens; refreshes if expired.
 * 2. Fetches new Interac emails from Gmail.
 * 3. Deduplicates by rawEmailId.
 * 4. Runs the Interac email parser (Phase 3) inline.
 * 5. Stores structured fields + parse status in incoming_transfers.
 */
export const pollGmailTask = schedules.task({
  id: "poll-gmail-interac",
  cron: "*/5 * * * *",
  run: async () => {
    const { encrypt, decrypt } = await import("../lib/encryption");
    const {
      getGmailClient,
      fetchInteracEmails,
      refreshAccessToken,
    } = await import("../lib/gmail");
    const { ingestInteracEmail } = await import("../lib/email/ingestTransfer");

    const DATABASE_URL = process.env.DATABASE_URL;
    if (!DATABASE_URL) throw new Error("DATABASE_URL not set");

    const sql = neon(DATABASE_URL);
    const db = drizzle(sql, { schema });

    const activeConnections = await db
      .select()
      .from(schema.emailConnections)
      .where(eq(schema.emailConnections.isActive, true));

    console.log(
      `[poll-gmail] Processing ${activeConnections.length} active connections`
    );

    let totalFetched = 0;
    let totalNew = 0;
    let totalParsed = 0;
    let totalFlagged = 0;
    let totalFailed = 0;

    for (const connection of activeConnections) {
      try {
        if (
          !connection.encryptedAccessToken ||
          !connection.encryptedRefreshToken
        ) {
          console.warn(
            `[poll-gmail] Connection ${connection.id} has no tokens, skipping`
          );
          continue;
        }

        let accessToken = decrypt(connection.encryptedAccessToken);
        const refreshToken = decrypt(connection.encryptedRefreshToken);

        // Refresh token if it's expired (or within 5 minutes of expiry)
        const expiryBuffer = 5 * 60 * 1000;
        const isExpired =
          connection.tokenExpiresAt &&
          connection.tokenExpiresAt.getTime() - Date.now() < expiryBuffer;

        if (isExpired) {
          try {
            const refreshed = await refreshAccessToken(refreshToken);
            if (refreshed.accessToken) {
              accessToken = refreshed.accessToken;
              const newEncryptedAccess = encrypt(refreshed.accessToken);
              await db
                .update(schema.emailConnections)
                .set({
                  encryptedAccessToken: newEncryptedAccess,
                  tokenExpiresAt: refreshed.expiryDate,
                  updatedAt: new Date(),
                })
                .where(eq(schema.emailConnections.id, connection.id));
            }
          } catch (refreshErr) {
            console.error(
              `[poll-gmail] Token refresh failed for ${connection.id}:`,
              refreshErr
            );
            continue;
          }
        }

        const gmail = getGmailClient(accessToken, refreshToken);

        const syncAfter = connection.lastSyncedAt
          ? new Date(connection.lastSyncedAt.getTime() - 24 * 60 * 60 * 1000)
          : undefined;

        const emails = await fetchInteracEmails(gmail, syncAfter);

        totalFetched += emails.length;

        for (const email of emails) {
          const result = await ingestInteracEmail(db, {
            orgId: connection.orgId,
            clientId: connection.clientId,
            rawEmailId: email.messageId,
            htmlBody: email.htmlBody,
            textBody: email.textBody,
            authenticationResults: email.authenticationResults,
            receivedAt: email.receivedAt,
            ingestionSource: "gmail",
            relaxAuthentication: false,
          });

          if (result.status === "duplicate") continue;

          if (result.status === "ignored") {
            totalFailed++;
            console.warn(
              `[poll-gmail] Ingest ignored for message ${email.messageId}: ${result.reason}`
            );
            continue;
          }

          totalNew++;
          if (result.parseStatus === "flagged") {
            totalFlagged++;
          } else if (result.parseStatus === "failed") {
            totalFailed++;
          } else {
            totalParsed++;
          }
        }

        await db
          .update(schema.emailConnections)
          .set({ lastSyncedAt: new Date(), updatedAt: new Date() })
          .where(eq(schema.emailConnections.id, connection.id));
      } catch (error) {
        console.error(
          `[poll-gmail] Error processing connection ${connection.id}:`,
          error
        );
      }
    }

    console.log(
      `[poll-gmail] Done. Fetched: ${totalFetched}, New: ${totalNew}, Parsed ok: ${totalParsed}, Flagged: ${totalFlagged}, Failed: ${totalFailed}`
    );

    return {
      totalFetched,
      totalNew,
      totalParsed,
      totalFlagged,
      totalFailed,
      connectionsProcessed: activeConnections.length,
    };
  },
});
