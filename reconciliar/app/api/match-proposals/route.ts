import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/drizzle/db";
import {
  matchProposals,
  incomingTransfers,
  invoices,
  clients,
} from "@/drizzle/schema";
import { getOrCreateDbOrgId } from "@/lib/db/org";
import { runMatchingForClient } from "@/lib/matching/persistProposals";
import { and, desc, eq, inArray } from "drizzle-orm";

export async function GET(request: Request) {
  const { userId, orgId, orgSlug } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("clientId");
  const status = searchParams.get("status") ?? "pending";

  if (!clientId) {
    return NextResponse.json({ error: "clientId is required" }, { status: 400 });
  }

  const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);

  const proposals = await db
    .select()
    .from(matchProposals)
    .where(
      and(
        eq(matchProposals.orgId, dbOrgId),
        eq(matchProposals.clientId, clientId),
        eq(matchProposals.status, status)
      )
    )
    .orderBy(desc(matchProposals.confidenceScore));

  const transferIds = Array.from(new Set(proposals.flatMap((p) => p.transferIds)));
  const invoiceIds = Array.from(new Set(proposals.flatMap((p) => p.invoiceIds)));

  const transferRows =
    transferIds.length > 0
      ? await db
          .select()
          .from(incomingTransfers)
          .where(
            and(
              eq(incomingTransfers.orgId, dbOrgId),
              inArray(incomingTransfers.id, transferIds)
            )
          )
      : [];

  const invoiceRows =
    invoiceIds.length > 0
      ? await db
          .select()
          .from(invoices)
          .where(
            and(
              eq(invoices.orgId, dbOrgId),
              inArray(invoices.id, invoiceIds)
            )
          )
      : [];

  const transferMap = new Map(transferRows.map((t) => [t.id, t]));
  const invoiceMap = new Map(invoiceRows.map((i) => [i.id, i]));

  const enriched = proposals.map((p) => ({
    ...p,
    transfers: p.transferIds
      .map((id) => transferMap.get(id))
      .filter(Boolean),
    matchedInvoices: p.invoiceIds
      .map((id) => invoiceMap.get(id))
      .filter(Boolean),
  }));

  return NextResponse.json({ proposals: enriched });
}

export async function POST(request: Request) {
  const { userId, orgId, orgSlug } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { clientId?: string };
  const clientId = body.clientId;

  if (!clientId) {
    return NextResponse.json({ error: "clientId is required" }, { status: 400 });
  }

  const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);

  const [client] = await db
    .select()
    .from(clients)
    .where(
      and(
        eq(clients.id, clientId),
        eq(clients.orgId, dbOrgId),
        eq(clients.isActive, true)
      )
    )
    .limit(1);

  if (!client) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }

  const result = await runMatchingForClient(db, dbOrgId, clientId);

  return NextResponse.json(result);
}
