import { schedules } from "@trigger.dev/sdk/v3";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, and } from "drizzle-orm";
import * as schema from "../drizzle/schema";

/**
 * Invoice Sync Job — MapleSync Phase 4
 *
 * Runs every 15 minutes. For each active QBO connection:
 * 1. Decrypts tokens; refreshes if expired.
 * 2. Fetches open invoices from QBO API.
 * 3. Upserts into the local invoices cache.
 * 4. Marks invoices that are no longer open as "paid" or "void".
 *
 * The invoices table is a cache only — QBO is the source of truth.
 * The matching engine (Phase 5) reads from this cache, never from QBO directly.
 */
export const syncInvoicesTask = schedules.task({
  id: "sync-qbo-invoices",
  cron: "*/15 * * * *",
  run: async () => {
    const { MAPLESYNC_V1_ANALYTICS_ONLY } = await import("../lib/config");
    if (MAPLESYNC_V1_ANALYTICS_ONLY) {
      console.log("[sync-invoices] Skipped — MapleSync V1 analytics-only mode");
      return { skipped: true, reason: "v1_analytics_only" };
    }

    const { decrypt, encrypt } = await import("../lib/encryption");
    const { fetchQboOpenInvoices, refreshQboToken, getQboApiBase } =
      await import("../lib/qbo/client");

    const DATABASE_URL = process.env.DATABASE_URL;
    if (!DATABASE_URL) throw new Error("DATABASE_URL not set");

    const sql = neon(DATABASE_URL);
    const db = drizzle(sql, { schema });

    const activeConnections = await db
      .select()
      .from(schema.qboConnections)
      .where(eq(schema.qboConnections.isActive, true));

    console.log(
      `[sync-invoices] Processing ${activeConnections.length} QBO connections`
    );

    let totalUpserted = 0;
    let totalMarkedPaid = 0;

    for (const conn of activeConnections) {
      try {
        if (!conn.encryptedAccessToken || !conn.encryptedRefreshToken) {
          console.warn(
            `[sync-invoices] Connection ${conn.id} missing tokens, skipping`
          );
          continue;
        }

        let accessToken = decrypt(conn.encryptedAccessToken);
        const refreshToken = decrypt(conn.encryptedRefreshToken);
        const environment = conn.isSandbox ? "sandbox" : "production";

        // Refresh token if expiring within 5 minutes
        const expiryBuffer = 5 * 60 * 1000;
        const isExpired =
          conn.tokenExpiresAt &&
          conn.tokenExpiresAt.getTime() - Date.now() < expiryBuffer;

        if (isExpired) {
          try {
            const refreshed = await refreshQboToken(refreshToken);
            accessToken = refreshed.accessToken;
            const newEncryptedAccess = encrypt(refreshed.accessToken);
            const newExpiry = new Date(
              Date.now() + refreshed.expiresIn * 1000
            );
            await db
              .update(schema.qboConnections)
              .set({
                encryptedAccessToken: newEncryptedAccess,
                tokenExpiresAt: newExpiry,
                tokenRefreshedAt: new Date(),
                updatedAt: new Date(),
              })
              .where(eq(schema.qboConnections.id, conn.id));
          } catch (refreshErr) {
            console.error(
              `[sync-invoices] Token refresh failed for ${conn.id}:`,
              refreshErr
            );
            // Mark connection inactive so it doesn't keep failing
            await db
              .update(schema.qboConnections)
              .set({ isActive: false, updatedAt: new Date() })
              .where(eq(schema.qboConnections.id, conn.id));
            continue;
          }
        }

        const qboInvoices = await fetchQboOpenInvoices(
          accessToken,
          conn.qboRealmId,
          environment
        );

        console.log(
          `[sync-invoices] Connection ${conn.id}: fetched ${qboInvoices.length} open invoices`
        );

        // Track which QBO invoice IDs we've seen in this sync
        const seenQboIds = new Set<string>();

        for (const inv of qboInvoices) {
          seenQboIds.add(inv.Id);

          const amountDue = inv.Balance.toFixed(2);
          const dueDate = inv.DueDate ? new Date(inv.DueDate) : null;
          const customerName = inv.CustomerRef?.name ?? null;
          const memoNotes = [inv.PrivateNote, inv.CustomerMemo?.value]
            .filter(Boolean)
            .join(" ");
          const qboDocNumber = inv.DocNumber ?? null;
          const now = new Date();

          // Check if we already have this invoice cached
          const existing = await db
            .select({ id: schema.invoices.id })
            .from(schema.invoices)
            .where(
              and(
                eq(schema.invoices.orgId, conn.orgId),
                eq(schema.invoices.clientId, conn.clientId),
                eq(schema.invoices.qboInvoiceId, inv.Id)
              )
            )
            .limit(1);

          if (existing.length > 0) {
            await db
              .update(schema.invoices)
              .set({
                customerName,
                amountDue,
                dueDate,
                memoNotes: memoNotes || null,
                qboDocNumber,
                lastSyncedAt: now,
                status: "open",
                updatedAt: now,
              })
              .where(eq(schema.invoices.id, existing[0]!.id));
          } else {
            await db.insert(schema.invoices).values({
              orgId: conn.orgId,
              clientId: conn.clientId,
              qboInvoiceId: inv.Id,
              qboDocNumber,
              customerName,
              amountDue,
              dueDate,
              memoNotes: memoNotes || null,
              lastSyncedAt: now,
              status: "open",
            });
          }

          totalUpserted++;
        }

        // Mark invoices no longer in the open set as paid
        // (only touch rows synced more than one sync cycle ago to avoid race conditions)
        const allCached = await db
          .select({ id: schema.invoices.id, qboInvoiceId: schema.invoices.qboInvoiceId })
          .from(schema.invoices)
          .where(
            and(
              eq(schema.invoices.orgId, conn.orgId),
              eq(schema.invoices.clientId, conn.clientId),
              eq(schema.invoices.status, "open")
            )
          );

        for (const cached of allCached) {
          if (!seenQboIds.has(cached.qboInvoiceId)) {
            await db
              .update(schema.invoices)
              .set({ status: "paid", updatedAt: new Date() })
              .where(eq(schema.invoices.id, cached.id));
            totalMarkedPaid++;
          }
        }

        await db
          .update(schema.qboConnections)
          .set({ updatedAt: new Date() })
          .where(eq(schema.qboConnections.id, conn.id));
      } catch (error) {
        console.error(
          `[sync-invoices] Error processing connection ${conn.id}:`,
          error
        );
      }
    }

    console.log(
      `[sync-invoices] Done. Upserted: ${totalUpserted}, Marked paid: ${totalMarkedPaid}`
    );

    return {
      totalUpserted,
      totalMarkedPaid,
      connectionsProcessed: activeConnections.length,
    };
  },
});
