import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/drizzle/db";
import {
  clients,
  incomingTransfers,
  invoices,
} from "@/drizzle/schema";
import { getOrCreateDbOrgId } from "@/lib/db/org";
import { createManualProposal } from "@/lib/matching/persistProposals";
import { and, eq, inArray } from "drizzle-orm";

export async function POST(request: Request) {
  const { userId, orgId, orgSlug } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    clientId?: string;
    transferId?: string;
    invoiceIds?: string[];
  };

  const { clientId, transferId, invoiceIds } = body;

  if (!clientId || !transferId || !invoiceIds?.length) {
    return NextResponse.json(
      { error: "clientId, transferId, and invoiceIds are required" },
      { status: 400 }
    );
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

  const [transfer] = await db
    .select()
    .from(incomingTransfers)
    .where(
      and(
        eq(incomingTransfers.id, transferId),
        eq(incomingTransfers.orgId, dbOrgId),
        eq(incomingTransfers.clientId, clientId)
      )
    )
    .limit(1);

  if (!transfer) {
    return NextResponse.json({ error: "Transfer not found" }, { status: 404 });
  }

  const invoiceRows = await db
    .select()
    .from(invoices)
    .where(
      and(
        eq(invoices.orgId, dbOrgId),
        eq(invoices.clientId, clientId),
        inArray(invoices.id, invoiceIds)
      )
    );

  if (invoiceRows.length !== invoiceIds.length) {
    return NextResponse.json(
      { error: "One or more invoices not found" },
      { status: 400 }
    );
  }

  const proposalId = await createManualProposal(
    db,
    dbOrgId,
    clientId,
    transferId,
    invoiceIds
  );

  return NextResponse.json({ proposalId }, { status: 201 });
}
