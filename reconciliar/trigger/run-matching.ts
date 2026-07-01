import { schedules } from "@trigger.dev/sdk/v3";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq } from "drizzle-orm";
import * as schema from "../drizzle/schema";

/**
 * Matching Job — MapleSync Phase 5
 *
 * Runs every 10 minutes after invoice sync. For each active client:
 * 1. Loads unmatched parsed transfers + open invoices
 * 2. Runs the fuzzy matching engine
 * 3. Persists new match proposals (pending review)
 */
export const runMatchingTask = schedules.task({
  id: "run-transfer-matching",
  cron: "*/10 * * * *",
  run: async () => {
    const { MAPLESYNC_V1_ANALYTICS_ONLY } = await import("../lib/config");
    if (MAPLESYNC_V1_ANALYTICS_ONLY) {
      console.log("[run-matching] Skipped — MapleSync V1 analytics-only mode");
      return { skipped: true, reason: "v1_analytics_only" };
    }

    const { runMatchingForClient } = await import(
      "../lib/matching/persistProposals"
    );

    const DATABASE_URL = process.env.DATABASE_URL;
    if (!DATABASE_URL) throw new Error("DATABASE_URL not set");

    const sql = neon(DATABASE_URL);
    const db = drizzle(sql, { schema });

    const activeClients = await db
      .select({
        orgId: schema.clients.orgId,
        clientId: schema.clients.id,
      })
      .from(schema.clients)
      .where(eq(schema.clients.isActive, true));

    let totalProposals = 0;
    let totalTransfers = 0;

    for (const { orgId, clientId } of activeClients) {
      try {
        const result = await runMatchingForClient(db, orgId, clientId);
        totalProposals += result.proposalsCreated;
        totalTransfers += result.transfersProcessed;
      } catch (err) {
        console.error(
          `[run-matching] Error for client ${clientId}:`,
          err
        );
      }
    }

    console.log(
      `[run-matching] Done. Transfers processed: ${totalTransfers}, Proposals created: ${totalProposals}`
    );

    return {
      clientsProcessed: activeClients.length,
      totalTransfers,
      totalProposals,
    };
  },
});
