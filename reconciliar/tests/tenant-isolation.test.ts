import { describe, it, expect } from "vitest";
import {
  buildWhereConditions,
  describeWhereFilters,
} from "@/lib/analytics/queryHelpers";
import type { AnalyticsFilters } from "@/lib/analytics/types";

describe("analytics tenant scoping", () => {
  const orgId = "org-uuid-123";

  it("always scopes by orgId", () => {
    const filters: AnalyticsFilters = {
      dateRange: { startDate: null, endDate: null },
    };
    const meta = describeWhereFilters(orgId, filters);
    expect(meta.orgId).toBe(orgId);
    expect(buildWhereConditions(orgId, filters)).toBeDefined();
  });

  it("defaults parse status to ok", () => {
    const filters: AnalyticsFilters = {
      dateRange: { startDate: null, endDate: null },
    };
    expect(describeWhereFilters(orgId, filters).status).toBe("ok");
  });

  it("includes clientId when specified", () => {
    const filters: AnalyticsFilters = {
      clientId: "client-abc",
      dateRange: { startDate: null, endDate: null },
    };
    expect(describeWhereFilters(orgId, filters).clientId).toBe("client-abc");
  });

  it("ignores clientId when set to all", () => {
    const filters: AnalyticsFilters = {
      clientId: "all",
      dateRange: { startDate: null, endDate: null },
    };
    expect(describeWhereFilters(orgId, filters).clientId).toBeNull();
  });
});
