import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/drizzle/db";
import { incomingTransfers } from "@/drizzle/schema";
import { getOrCreateDbOrgId } from "@/lib/db/org";
import { parseAnalyticsFilters } from "@/lib/analytics/parseFilters";
import { and, desc, eq, gte, lte } from "drizzle-orm";

export async function GET(request: Request) {
  const { orgId, orgSlug } = await auth();
  if (!orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);
  const filters = parseAnalyticsFilters(Object.fromEntries(searchParams));
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "200", 10), 1000);

  const conditions = [
    eq(incomingTransfers.orgId, dbOrgId),
    eq(incomingTransfers.parseStatus, filters.status ?? "ok"),
  ];

  if (filters.clientId && filters.clientId !== "all") {
    conditions.push(eq(incomingTransfers.clientId, filters.clientId));
  }
  if (filters.dateRange.startDate) {
    conditions.push(gte(incomingTransfers.receivedAt, new Date(filters.dateRange.startDate)));
  }
  if (filters.dateRange.endDate) {
    conditions.push(lte(incomingTransfers.receivedAt, new Date(filters.dateRange.endDate)));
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
      id: incomingTransfers.id,
      senderName: incomingTransfers.senderName,
      amount: incomingTransfers.amount,
      referenceNumber: incomingTransfers.referenceNumber,
      receivedAt: incomingTransfers.receivedAt,
      parseStatus: incomingTransfers.parseStatus,
      ingestionSource: incomingTransfers.ingestionSource,
    })
    .from(incomingTransfers)
    .where(and(...conditions))
    .orderBy(desc(incomingTransfers.receivedAt))
    .limit(limit);

  return NextResponse.json({
    data: rows.map((r) => ({
      ...r,
      receivedAt: r.receivedAt.toISOString(),
    })),
  });
}
