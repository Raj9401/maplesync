import { and, eq, gte, lte } from "drizzle-orm";
import * as schema from "@/drizzle/schema";
import type { AnalyticsFilters } from "./types";

/**
 * Shared filter builder for analytics queries — exported for tenant isolation tests.
 */
export function buildWhereConditions(
  orgId: string,
  filters: AnalyticsFilters
) {
  const conditions = [
    eq(schema.incomingTransfers.orgId, orgId),
    eq(schema.incomingTransfers.parseStatus, filters.status ?? "ok"),
  ];

  if (filters.clientId && filters.clientId !== "all") {
    conditions.push(eq(schema.incomingTransfers.clientId, filters.clientId));
  }

  if (filters.dateRange.startDate) {
    conditions.push(
      gte(
        schema.incomingTransfers.receivedAt,
        new Date(filters.dateRange.startDate)
      )
    );
  }

  if (filters.dateRange.endDate) {
    conditions.push(
      lte(
        schema.incomingTransfers.receivedAt,
        new Date(filters.dateRange.endDate)
      )
    );
  }

  if (filters.minAmount) {
    conditions.push(gte(schema.incomingTransfers.amount, filters.minAmount));
  }

  if (filters.maxAmount) {
    conditions.push(lte(schema.incomingTransfers.amount, filters.maxAmount));
  }

  if (filters.senderName) {
    conditions.push(eq(schema.incomingTransfers.senderName, filters.senderName));
  }

  return and(...conditions);
}

/** Plain-object summary for tests and debugging — not for query execution. */
export function describeWhereFilters(
  orgId: string,
  filters: AnalyticsFilters
) {
  return {
    orgId,
    status: filters.status ?? "ok",
    clientId:
      filters.clientId && filters.clientId !== "all"
        ? filters.clientId
        : null,
    startDate: filters.dateRange.startDate,
    endDate: filters.dateRange.endDate,
    minAmount: filters.minAmount ?? null,
    maxAmount: filters.maxAmount ?? null,
    senderName: filters.senderName ?? null,
  };
}
