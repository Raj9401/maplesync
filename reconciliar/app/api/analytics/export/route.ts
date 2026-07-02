import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/drizzle/db";
import { incomingTransfers, clients } from "@/drizzle/schema";
import { getOrCreateDbOrgId } from "@/lib/db/org";
import { parseAnalyticsFilters } from "@/lib/analytics/parseFilters";
import { and, desc, eq, gte, lte } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const { orgId, orgSlug } = await auth();
  if (!orgId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);
  const searchParams = Object.fromEntries(req.nextUrl.searchParams.entries());
  const filters = parseAnalyticsFilters(searchParams);

  const conditions = [
    eq(incomingTransfers.orgId, dbOrgId),
    eq(incomingTransfers.parseStatus, filters.status ?? "ok"),
  ];
  if (filters.clientId && filters.clientId !== "all") {
    conditions.push(eq(incomingTransfers.clientId, filters.clientId));
  }
  if (filters.dateRange.startDate) {
    conditions.push(
      gte(incomingTransfers.receivedAt, new Date(filters.dateRange.startDate))
    );
  }
  if (filters.dateRange.endDate) {
    conditions.push(
      lte(incomingTransfers.receivedAt, new Date(filters.dateRange.endDate))
    );
  }
  if (filters.minAmount) {
    conditions.push(gte(incomingTransfers.amount, filters.minAmount));
  }
  if (filters.maxAmount) {
    conditions.push(lte(incomingTransfers.amount, filters.maxAmount));
  }
  if (filters.senderName) {
    conditions.push(eq(incomingTransfers.senderName, filters.senderName));
  }

  const rows = await db
    .select({
      receivedAt: incomingTransfers.receivedAt,
      senderName: incomingTransfers.senderName,
      amount: incomingTransfers.amount,
      referenceNumber: incomingTransfers.referenceNumber,
      parseStatus: incomingTransfers.parseStatus,
      ingestionSource: incomingTransfers.ingestionSource,
      clientName: clients.name,
    })
    .from(incomingTransfers)
    .leftJoin(clients, eq(incomingTransfers.clientId, clients.id))
    .where(and(...conditions))
    .orderBy(desc(incomingTransfers.receivedAt))
    .limit(10000);

  const escape = (v: string | null | undefined) =>
    `"${(v ?? "").replace(/"/g, '""')}"`;

  const headers = [
    "Date",
    "Workspace",
    "Sender",
    "Amount (CAD)",
    "Reference",
    "Status",
    "Source",
  ];
  const csvRows = rows.map((r) =>
    [
      r.receivedAt.toISOString(),
      escape(r.clientName),
      escape(r.senderName || "Unknown"),
      r.amount,
      escape(r.referenceNumber),
      r.parseStatus,
      r.ingestionSource ?? "",
    ].join(",")
  );
  const csv = [headers.join(","), ...csvRows].join("\n");

  const filename = `maplesync-transactions-${
    new Date().toISOString().split("T")[0]
  }.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv;charset=utf-8;",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
