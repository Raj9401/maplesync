import { describe, it, expect } from "vitest";
import {
  organizations,
  clients,
  emailConnections,
  qboConnections,
  incomingTransfers,
  invoices,
  matchProposals,
  reconciliationActions,
} from "@/drizzle/schema";
import { getTableName } from "drizzle-orm";

describe("Schema shape validation", () => {
  it("all 8 core tables are defined", () => {
    const tables = [
      organizations,
      clients,
      emailConnections,
      qboConnections,
      incomingTransfers,
      invoices,
      matchProposals,
      reconciliationActions,
    ];
    expect(tables).toHaveLength(8);
    tables.forEach((table) => {
      expect(table).toBeDefined();
    });
  });

  it("table names are correct", () => {
    expect(getTableName(organizations)).toBe("organizations");
    expect(getTableName(clients)).toBe("clients");
    expect(getTableName(emailConnections)).toBe("email_connections");
    expect(getTableName(qboConnections)).toBe("qbo_connections");
    expect(getTableName(incomingTransfers)).toBe("incoming_transfers");
    expect(getTableName(invoices)).toBe("invoices");
    expect(getTableName(matchProposals)).toBe("match_proposals");
    expect(getTableName(reconciliationActions)).toBe("reconciliation_actions");
  });

  it("organizations table has required columns", () => {
    const columns = Object.keys(organizations);
    expect(columns).toContain("id");
    expect(columns).toContain("clerkOrgId");
    expect(columns).toContain("name");
    expect(columns).toContain("billingPlan");
    expect(columns).toContain("subscriptionStatus");
    expect(columns).toContain("createdAt");
    expect(columns).toContain("updatedAt");
  });

  it("all client-data tables have orgId column", () => {
    const clientDataTables = [
      clients,
      emailConnections,
      qboConnections,
      incomingTransfers,
      invoices,
      matchProposals,
      reconciliationActions,
    ];

    clientDataTables.forEach((table) => {
      const columns = Object.keys(table);
      expect(columns).toContain("orgId");
    });
  });

  it("all sub-client tables have clientId column", () => {
    const subClientTables = [
      emailConnections,
      qboConnections,
      incomingTransfers,
      invoices,
      matchProposals,
      reconciliationActions,
    ];

    subClientTables.forEach((table) => {
      const columns = Object.keys(table);
      expect(columns).toContain("clientId");
    });
  });

  it("reconciliation_actions has no updatedAt (append-only)", () => {
    const columns = Object.keys(reconciliationActions);
    expect(columns).not.toContain("updatedAt");
  });

  it("clients table has inboundToken for Postmark routing", () => {
    const columns = Object.keys(clients);
    expect(columns).toContain("inboundToken");
  });

  it("incoming_transfers has ingestionSource", () => {
    const columns = Object.keys(incomingTransfers);
    expect(columns).toContain("ingestionSource");
  });

  it("incoming_transfers has dedup key rawEmailId", () => {
    const columns = Object.keys(incomingTransfers);
    expect(columns).toContain("rawEmailId");
  });

  it("incoming_transfers has spfDkimPass for fraud detection", () => {
    const columns = Object.keys(incomingTransfers);
    expect(columns).toContain("spfDkimPass");
    expect(columns).toContain("parseStatus");
    expect(columns).toContain("rawBodyHash");
  });

  it("match_proposals has confidence scoring fields", () => {
    const columns = Object.keys(matchProposals);
    expect(columns).toContain("confidenceScore");
    expect(columns).toContain("matchReason");
    expect(columns).toContain("transferIds");
    expect(columns).toContain("invoiceIds");
  });
});
