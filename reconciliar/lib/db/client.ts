import { db } from "@/drizzle/db";
import { clients } from "@/drizzle/schema";
import { generateInboundToken } from "@/lib/inbound/token";
import { eq } from "drizzle-orm";

/**
 * Ensures a client has an inbound token (lazy backfill for rows created before Postmark).
 */
export async function ensureInboundToken(clientId: string): Promise<string> {
  const [row] = await db
    .select({ inboundToken: clients.inboundToken })
    .from(clients)
    .where(eq(clients.id, clientId))
    .limit(1);

  if (!row) {
    throw new Error(`Client not found: ${clientId}`);
  }

  if (row.inboundToken) {
    return row.inboundToken;
  }

  const inboundToken = generateInboundToken();
  await db
    .update(clients)
    .set({ inboundToken, updatedAt: new Date() })
    .where(eq(clients.id, clientId));

  return inboundToken;
}
