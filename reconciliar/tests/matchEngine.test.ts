import { describe, it, expect } from "vitest";
import {
  matchTransferToInvoices,
  matchTransfersToInvoices,
  SCORE_EXACT_AMOUNT_SINGLE,
  THRESHOLD_HIGH,
  type TransferInput,
  type InvoiceInput,
} from "@/lib/matching/matchEngine";

const transfer = (
  overrides: Partial<TransferInput> & { id: string; amount: string }
): TransferInput => ({
  senderName: "John Smith",
  referenceNumber: null,
  ...overrides,
});

const invoice = (
  overrides: Partial<InvoiceInput> & { id: string; amountDue: string }
): InvoiceInput => ({
  customerName: "John Smith",
  memoNotes: null,
  ...overrides,
});

describe("matchEngine — single exact amount", () => {
  it("returns high-confidence match for unique exact amount + exact name", () => {
    const t = transfer({ id: "t1", amount: "500.00" });
    const invs = [invoice({ id: "i1", amountDue: "500.00" })];

    const results = matchTransferToInvoices(t, invs);
    expect(results).toHaveLength(1);
    expect(results[0]!.confidenceScore).toBeGreaterThanOrEqual(THRESHOLD_HIGH);
    expect(results[0]!.matchType).toBe("single");
    expect(results[0]!.invoiceIds).toEqual(["i1"]);
    expect(results[0]!.confidenceLevel).toBe("high");
  });

  it("returns multiple proposals when several invoices share the same amount", () => {
    const t = transfer({ id: "t1", amount: "500.00", senderName: "Jane Doe" });
    const invs = [
      invoice({ id: "i1", amountDue: "500.00", customerName: "Jane Doe" }),
      invoice({ id: "i2", amountDue: "500.00", customerName: "Bob Jones" }),
    ];

    const results = matchTransferToInvoices(t, invs);
    expect(results.length).toBeGreaterThanOrEqual(2);
    const best = results[0]!;
    expect(best.invoiceIds).toEqual(["i1"]);
    expect(best.confidenceScore).toBeGreaterThan(
      results.find((r) => r.invoiceIds[0] === "i2")!.confidenceScore
    );
  });

  it("exact amount without name still produces a proposal", () => {
    const t = transfer({ id: "t1", amount: "250.00", senderName: null });
    const invs = [invoice({ id: "i1", amountDue: "250.00", customerName: "Unknown Corp" })];

    const results = matchTransferToInvoices(t, invs);
    expect(results).toHaveLength(1);
    expect(results[0]!.confidenceScore).toBe(SCORE_EXACT_AMOUNT_SINGLE);
  });
});

describe("matchEngine — reference number in memo", () => {
  it("boosts score when reference appears in invoice memo", () => {
    const t = transfer({
      id: "t1",
      amount: "500.00",
      referenceNumber: "C1AqP4aZ5EWU",
    });
    const invs = [
      invoice({
        id: "i1",
        amountDue: "500.00",
        memoNotes: "Payment ref C1AqP4aZ5EWU for March rent",
      }),
    ];

    const results = matchTransferToInvoices(t, invs);
    expect(results[0]!.confidenceScore).toBe(100);
    expect(results[0]!.matchReason.signals.some((s) => s.name === "reference_in_memo")).toBe(true);
  });
});

describe("matchEngine — name matching", () => {
  it("scores fuzzy name match for J Smith vs John Smith", () => {
    const t = transfer({ id: "t1", amount: "100.00", senderName: "J Smith" });
    const invs = [invoice({ id: "i1", amountDue: "100.00", customerName: "John Smith" })];

    const results = matchTransferToInvoices(t, invs);
    expect(results[0]!.matchReason.signals.some((s) => s.name === "name_fuzzy" || s.name === "name_token")).toBe(true);
  });

  it("scores token match on shared last name", () => {
    const t = transfer({ id: "t1", amount: "100.00", senderName: "M Tremblay" });
    const invs = [invoice({ id: "i1", amountDue: "100.00", customerName: "Marie Tremblay" })];

    const results = matchTransferToInvoices(t, invs);
    expect(results[0]!.matchReason.signals.some((s) => s.name === "name_token" || s.name === "name_fuzzy")).toBe(true);
  });
});

describe("matchEngine — combined payments", () => {
  it("finds 2-invoice combination summing to transfer amount", () => {
    const t = transfer({ id: "t1", amount: "1500.00", senderName: "Acme Corp" });
    const invs = [
      invoice({ id: "i1", amountDue: "1000.00", customerName: "Acme Corp" }),
      invoice({ id: "i2", amountDue: "500.00", customerName: "Acme Corp" }),
      invoice({ id: "i3", amountDue: "200.00", customerName: "Other" }),
    ];

    const results = matchTransferToInvoices(t, invs);
    const combined = results.filter((r) => r.matchType === "combined");
    expect(combined.length).toBeGreaterThan(0);
    const combo = combined.find(
      (r) =>
        r.invoiceIds.includes("i1") &&
        r.invoiceIds.includes("i2") &&
        r.invoiceIds.length === 2
    );
    expect(combo).toBeDefined();
  });

  it("respects $0.01 tolerance on combined sums", () => {
    const t = transfer({ id: "t1", amount: "100.00", senderName: null });
    const invs = [
      invoice({ id: "i1", amountDue: "50.00" }),
      invoice({ id: "i2", amountDue: "50.01" }),
    ];

    const results = matchTransferToInvoices(t, invs);
    const combined = results.filter((r) => r.matchType === "combined");
    expect(combined.some((r) => r.invoiceIds.length === 2)).toBe(true);
  });

  it("skips combined search when high-confidence single match exists", () => {
    const t = transfer({ id: "t1", amount: "500.00" });
    const invs = [
      invoice({ id: "i1", amountDue: "500.00" }),
      invoice({ id: "i2", amountDue: "250.00" }),
      invoice({ id: "i3", amountDue: "250.00" }),
    ];

    const results = matchTransferToInvoices(t, invs);
    expect(results.every((r) => r.matchType === "single")).toBe(true);
  });
});

describe("matchEngine — no matches", () => {
  it("returns empty when no invoice amounts match", () => {
    const t = transfer({ id: "t1", amount: "999.00" });
    const invs = [
      invoice({ id: "i1", amountDue: "100.00" }),
      invoice({ id: "i2", amountDue: "200.00" }),
    ];

    expect(matchTransferToInvoices(t, invs)).toHaveLength(0);
  });
});

describe("matchEngine — batch", () => {
  it("matches multiple transfers independently", () => {
    const transfers = [
      transfer({ id: "t1", amount: "100.00" }),
      transfer({ id: "t2", amount: "200.00" }),
    ];
    const invs = [
      invoice({ id: "i1", amountDue: "100.00" }),
      invoice({ id: "i2", amountDue: "200.00" }),
    ];

    const results = matchTransfersToInvoices(transfers, invs);
    expect(results.length).toBeGreaterThanOrEqual(2);
  });
});

describe("matchEngine — human-readable summary", () => {
  it("includes summary string in matchReason", () => {
    const t = transfer({ id: "t1", amount: "500.00" });
    const invs = [invoice({ id: "i1", amountDue: "500.00" })];

    const results = matchTransferToInvoices(t, invs);
    expect(results[0]!.matchReason.summary).toContain("Exact amount match");
  });
});
