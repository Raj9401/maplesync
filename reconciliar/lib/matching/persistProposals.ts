import { eq, and, inArray } from "drizzle-orm";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "@/drizzle/schema";
import {
  matchTransferToInvoices,
  type TransferInput,
  type InvoiceInput,
} from "./matchEngine";

type Db = NeonHttpDatabase<typeof schema>;

function proposalKey(transferIds: string[], invoiceIds: string[]): string {
  return [
    transferIds.slice().sort().join(","),
    invoiceIds.slice().sort().join(","),
  ].join("|");
}

/**
 * Runs the matching engine for a client and persists new proposals.
 * Skips transfers that already have pending or accepted proposals.
 */
export async function runMatchingForClient(
  db: Db,
  orgId: string,
  clientId: string
): Promise<{ transfersProcessed: number; proposalsCreated: number }> {
  const openInvoices = await db
    .select()
    .from(schema.invoices)
    .where(
      and(
        eq(schema.invoices.orgId, orgId),
        eq(schema.invoices.clientId, clientId),
        eq(schema.invoices.status, "open")
      )
    );

  const invoiceInputs: InvoiceInput[] = openInvoices.map((inv) => ({
    id: inv.id,
    customerName: inv.customerName,
    amountDue: inv.amountDue,
    memoNotes: inv.memoNotes,
  }));

  const parsedTransfers = await db
    .select()
    .from(schema.incomingTransfers)
    .where(
      and(
        eq(schema.incomingTransfers.orgId, orgId),
        eq(schema.incomingTransfers.clientId, clientId),
        eq(schema.incomingTransfers.parseStatus, "ok")
      )
    );

  const eligibleTransfers = parsedTransfers.filter(
    (t) => parseFloat(t.amount) > 0
  );

  if (eligibleTransfers.length === 0 || invoiceInputs.length === 0) {
    return { transfersProcessed: 0, proposalsCreated: 0 };
  }

  const existingProposals = await db
    .select()
    .from(schema.matchProposals)
    .where(
      and(
        eq(schema.matchProposals.orgId, orgId),
        eq(schema.matchProposals.clientId, clientId),
        inArray(schema.matchProposals.status, ["pending", "accepted"])
      )
    );

  const matchedTransferIds = new Set<string>();
  const existingKeys = new Set<string>();

  for (const p of existingProposals) {
    for (const tid of p.transferIds) matchedTransferIds.add(tid);
    existingKeys.add(proposalKey(p.transferIds, p.invoiceIds));
  }

  let proposalsCreated = 0;
  let transfersProcessed = 0;

  for (const row of eligibleTransfers) {
    if (matchedTransferIds.has(row.id)) continue;

    const transfer: TransferInput = {
      id: row.id,
      senderName: row.senderName,
      amount: row.amount,
      referenceNumber: row.referenceNumber,
    };

    const results = matchTransferToInvoices(transfer, invoiceInputs);
    transfersProcessed++;

    for (const result of results) {
      const key = proposalKey(result.transferIds, result.invoiceIds);
      if (existingKeys.has(key)) continue;

      await db.insert(schema.matchProposals).values({
        orgId,
        clientId,
        transferIds: result.transferIds,
        invoiceIds: result.invoiceIds,
        confidenceScore: result.confidenceScore,
        matchReason: result.matchReason,
        status: "pending",
      });

      existingKeys.add(key);
      proposalsCreated++;
    }
  }

  return { transfersProcessed, proposalsCreated };
}

/**
 * Creates a manual match proposal (override path).
 */
export async function createManualProposal(
  db: Db,
  orgId: string,
  clientId: string,
  transferId: string,
  invoiceIds: string[]
): Promise<string> {
  const [created] = await db
    .insert(schema.matchProposals)
    .values({
      orgId,
      clientId,
      transferIds: [transferId],
      invoiceIds,
      confidenceScore: 100,
      matchReason: {
        signals: [
          {
            name: "manual_override",
            points: 100,
            detail: "Manually selected by user",
          },
        ],
        summary: "Manual match — user selected invoices for this transfer.",
        matchType: invoiceIds.length > 1 ? "combined" : "single",
        confidenceLevel: "high",
      },
      status: "pending",
    })
    .returning({ id: schema.matchProposals.id });

  if (!created) throw new Error("Failed to create manual proposal");
  return created.id;
}
