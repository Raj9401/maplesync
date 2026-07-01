import { auth } from "@clerk/nextjs/server";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { MAPLESYNC_V1_ANALYTICS_ONLY } from "@/lib/config";
import { db } from "@/drizzle/db";
import {
  clients,
  matchProposals,
  incomingTransfers,
  invoices,
} from "@/drizzle/schema";
import { getOrCreateDbOrgId } from "@/lib/db/org";
import { and, desc, eq, inArray } from "drizzle-orm";
import { MatchReviewQueue } from "@/components/match-review-queue";
import type { ConfidenceLevel, MatchType } from "@/lib/matching/matchEngine";

interface Props {
  params: { clientId: string };
}

export default async function MatchReviewPage({ params }: Props) {
  const { orgId, orgSlug } = await auth();
  if (!orgId) redirect("/");

  if (MAPLESYNC_V1_ANALYTICS_ONLY) {
    redirect(`/dashboard/${params.clientId}`);
  }

  const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);

  const [client] = await db
    .select()
    .from(clients)
    .where(
      and(
        eq(clients.id, params.clientId),
        eq(clients.orgId, dbOrgId),
        eq(clients.isActive, true)
      )
    )
    .limit(1);

  if (!client) notFound();

  const proposalRows = await db
    .select()
    .from(matchProposals)
    .where(
      and(
        eq(matchProposals.orgId, dbOrgId),
        eq(matchProposals.clientId, client.id),
        eq(matchProposals.status, "pending")
      )
    )
    .orderBy(desc(matchProposals.confidenceScore));

  const transferIds = Array.from(
    new Set(proposalRows.flatMap((p) => p.transferIds))
  );
  const invoiceIds = Array.from(
    new Set(proposalRows.flatMap((p) => p.invoiceIds))
  );

  const transferRows =
    transferIds.length > 0
      ? await db
          .select()
          .from(incomingTransfers)
          .where(inArray(incomingTransfers.id, transferIds))
      : [];

  const invoiceRows =
    invoiceIds.length > 0
      ? await db.select().from(invoices).where(inArray(invoices.id, invoiceIds))
      : [];

  const transferMap = new Map(transferRows.map((t) => [t.id, t]));
  const invoiceMap = new Map(invoiceRows.map((i) => [i.id, i]));

  const enrichedProposals = proposalRows.map((p) => {
    const reason = p.matchReason as {
      summary: string;
      confidenceLevel: ConfidenceLevel;
      matchType: MatchType;
    };
    return {
      id: p.id,
      confidenceScore: p.confidenceScore,
      matchReason: reason,
      transfers: p.transferIds
        .map((id) => transferMap.get(id))
        .filter(Boolean)
        .map((t) => ({
          id: t!.id,
          senderName: t!.senderName,
          amount: t!.amount,
          referenceNumber: t!.referenceNumber,
          receivedAt: t!.receivedAt,
        })),
      matchedInvoices: p.invoiceIds
        .map((id) => invoiceMap.get(id))
        .filter(Boolean)
        .map((i) => ({
          id: i!.id,
          customerName: i!.customerName,
          amountDue: i!.amountDue,
          qboDocNumber: i!.qboDocNumber,
        })),
    };
  });

  const pendingProposalTransferIds = new Set(
    proposalRows.flatMap((p) => p.transferIds)
  );

  const allParsedTransfers = await db
    .select()
    .from(incomingTransfers)
    .where(
      and(
        eq(incomingTransfers.orgId, dbOrgId),
        eq(incomingTransfers.clientId, client.id),
        eq(incomingTransfers.parseStatus, "ok")
      )
    )
    .orderBy(desc(incomingTransfers.receivedAt));

  const unmatchedTransfers = allParsedTransfers
    .filter(
      (t) =>
        parseFloat(t.amount) > 0 && !pendingProposalTransferIds.has(t.id)
    )
    .map((t) => ({
      id: t.id,
      senderName: t.senderName,
      amount: t.amount,
      referenceNumber: t.referenceNumber,
      receivedAt: t.receivedAt.toISOString(),
    }));

  const openInvoices = await db
    .select()
    .from(invoices)
    .where(
      and(
        eq(invoices.orgId, dbOrgId),
        eq(invoices.clientId, client.id),
        eq(invoices.status, "open")
      )
    );

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Link
          href={`/dashboard/${client.id}`}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          &larr; Back to client
        </Link>
      </div>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">Match Review</h1>
        <p className="text-muted-foreground">
          {client.name} — review and confirm transfer-to-invoice matches
        </p>
      </div>

      <MatchReviewQueue
        clientId={client.id}
        proposals={enrichedProposals}
        unmatchedTransfers={unmatchedTransfers}
        openInvoices={openInvoices.map((i) => ({
          id: i.id,
          customerName: i.customerName,
          amountDue: i.amountDue,
          qboDocNumber: i.qboDocNumber,
        }))}
      />
    </div>
  );
}
