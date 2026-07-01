import { describe, it, expect } from "vitest";
import { enforceOrgScope } from "@/lib/auth";

describe("enforceOrgScope", () => {
  it("does not throw when orgIds match", () => {
    expect(() =>
      enforceOrgScope("org_123", "org_123")
    ).not.toThrow();
  });

  it("throws on orgId mismatch (cross-tenant access)", () => {
    expect(() =>
      enforceOrgScope("org_123", "org_456")
    ).toThrow("cross-tenant access denied");
  });
});
