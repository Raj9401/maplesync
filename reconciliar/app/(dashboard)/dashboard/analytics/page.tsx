import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/drizzle/db";
import { incomingTransfers } from "@/drizzle/schema";
import { getOrCreateDbOrgId } from "@/lib/db/org";
import {
  getRevenueMetrics,
  getRevenueTimeSeries,
  getTopCustomers,
  getPaymentDistribution,
  getCustomerInsights,
  getFilterOptions,
  getAdvancedInsights,
} from "@/lib/analytics/queries";
import { parseAnalyticsFilters } from "@/lib/analytics/parseFilters";
import { and, desc, eq, gte, lte } from "drizzle-orm";
import { AnalyticsDashboardClient } from "./client";

interface Props {
  searchParams: Record<string, string | string[] | undefined>;
}

export default async function AnalyticsPage({ searchParams }: Props) {
  const { orgId, orgSlug } = await auth();
  if (!orgId) redirect("/");

  const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);
  const filters = parseAnalyticsFilters(searchParams);

  const paymentConditions = [
    eq(incomingTransfers.orgId, dbOrgId),
    eq(incomingTransfers.parseStatus, filters.status ?? "ok"),
  ];
  if (filters.clientId && filters.clientId !== "all") {
    paymentConditions.push(eq(incomingTransfers.clientId, filters.clientId));
  }
  if (filters.dateRange.startDate) {
    paymentConditions.push(gte(incomingTransfers.receivedAt, new Date(filters.dateRange.startDate)));
  }
  if (filters.dateRange.endDate) {
    paymentConditions.push(lte(incomingTransfers.receivedAt, new Date(filters.dateRange.endDate)));
  }
  if (filters.minAmount) {
    paymentConditions.push(gte(incomingTransfers.amount, filters.minAmount));
  }
  if (filters.maxAmount) {
    paymentConditions.push(lte(incomingTransfers.amount, filters.maxAmount));
  }
  if (filters.senderName) {
    paymentConditions.push(eq(incomingTransfers.senderName, filters.senderName));
  }

  const [metrics, timeSeries, topCustomers, distribution, insights, filterOptions, paymentRows, advancedInsights] =
    await Promise.all([
      getRevenueMetrics(db, dbOrgId, filters),
      getRevenueTimeSeries(
        db,
        dbOrgId,
        filters,
        (searchParams.granularity as "day" | "week" | "month") ?? "day"
      ),
      getTopCustomers(db, dbOrgId, filters, 10),
      getPaymentDistribution(db, dbOrgId, filters),
      getCustomerInsights(db, dbOrgId, filters),
      getFilterOptions(db, dbOrgId),
      db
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
        .where(and(...paymentConditions))
        .orderBy(desc(incomingTransfers.receivedAt))
        .limit(200),
      getAdvancedInsights(db, dbOrgId, filters),
    ]);

  const payments = paymentRows.map((r) => ({
    ...r,
    receivedAt: r.receivedAt.toISOString(),
  }));

  return (
    <AnalyticsDashboardClient
      metrics={metrics}
      timeSeries={timeSeries}
      topCustomers={topCustomers}
      distribution={distribution}
      insights={insights}
      advancedInsights={advancedInsights}
      filterOptions={filterOptions}
      payments={payments}
      showSyncBanner={
        searchParams.success === "gmail_connected" ||
        searchParams.syncing === "1"
      }
    />
  );
}
