import type { AnalyticsFilters } from "./types";

export function parseAnalyticsFilters(
  searchParams: Record<string, string | string[] | undefined>
): AnalyticsFilters {
  const get = (key: string): string | null => {
    const val = searchParams[key];
    if (Array.isArray(val)) return val[0] ?? null;
    return val ?? null;
  };

  return {
    clientId: get("clientId"),
    dateRange: {
      startDate: get("startDate"),
      endDate: get("endDate"),
    },
    minAmount: get("minAmount"),
    maxAmount: get("maxAmount"),
    senderName: get("senderName"),
    status: get("status") || "ok",
  };
}
