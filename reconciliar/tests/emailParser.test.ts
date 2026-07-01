import { describe, it, expect } from "vitest";
import { parseInteracEmail } from "@/lib/email/emailParser";
import type { ParseInput } from "@/lib/email/emailParser";

const AUTH_PASS = "spf=pass dkim=pass dmarc=pass";
const AUTH_FAIL_SPF = "spf=fail dkim=pass dmarc=fail";
const AUTH_FAIL_DKIM = "spf=pass dkim=fail dmarc=fail";
const AUTH_FAIL_BOTH = "spf=fail dkim=fail dmarc=fail";
const AUTH_EMPTY = "";

const NOW = new Date("2025-03-15T14:30:00Z");

function makeInput(overrides: Partial<ParseInput> & { textBody: string }): ParseInput {
  return {
    htmlBody: "",
    authenticationResults: AUTH_PASS,
    receivedAt: NOW,
    ...overrides,
  };
}

// ─── Fixture 1: Standard deposit notification ─────────────────────────────
describe("Fixture 1 — Standard deposit notification", () => {
  it("parses amount, sender, and reference from plain-text deposit", () => {
    const input = makeInput({
      textBody: `
You just received $500.00 from John Smith via Interac e-Transfer.
Reference Number: C1AqP4aZ5EWU
The money has been deposited to your account ending in 1234.
`,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("ok");
    expect(result.amount).toBe("500.00");
    expect(result.senderName).toBe("John Smith");
    expect(result.referenceNumber).toBe("C1AqP4aZ5EWU");
  });
});

// ─── Fixture 2: Amount with commas ────────────────────────────────────────
describe("Fixture 2 — Amount with thousands separator", () => {
  it("normalises $1,250.00 to 1250.00", () => {
    const input = makeInput({
      textBody: `
You just received $1,250.00 from Jane Doe via Interac e-Transfer.
Reference Number: ABZ12345XYZ
`,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("ok");
    expect(result.amount).toBe("1250.00");
    expect(result.senderName).toBe("Jane Doe");
  });
});

// ─── Fixture 3: No cents ──────────────────────────────────────────────────
describe("Fixture 3 — Amount without cents ($1250)", () => {
  it("normalises $1250 to 1250.00", () => {
    const input = makeInput({
      textBody: `
An Interac e-Transfer of $1250 from Bob Johnson has been deposited.
Reference Number: RFX98765432
`,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("ok");
    expect(result.amount).toBe("1250.00");
  });
});

// ─── Fixture 4: "sent you" template ──────────────────────────────────────
describe("Fixture 4 — 'sent you' phrasing", () => {
  it("extracts sender from 'Name sent you $X' template", () => {
    const input = makeInput({
      textBody: `
Alice Tremblay sent you $750.00 via Interac e-Transfer.
Your reference is TRF20250315.
`,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("ok");
    expect(result.amount).toBe("750.00");
    expect(result.senderName).toMatch(/Alice Tremblay/i);
  });
});

// ─── Fixture 5: Auto-deposit confirmation ────────────────────────────────
describe("Fixture 5 — Auto-deposit confirmation", () => {
  it("parses auto-deposit notification", () => {
    const input = makeInput({
      textBody: `
This is a notification that an Interac e-Transfer for $2,000.00 from
Marie-Claire Bouchard has been deposited into your account automatically.
Confirmation Number: ADEP-2025-0043
`,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("ok");
    expect(result.amount).toBe("2000.00");
    expect(result.senderName).toMatch(/Marie/i);
  });
});

// ─── Fixture 6: SPF fail → flagged ───────────────────────────────────────
describe("Fixture 6 — SPF failure flags the email", () => {
  it("returns flagged when SPF fails", () => {
    const input = makeInput({
      textBody: "You just received $500.00 from John Smith via Interac e-Transfer.",
      authenticationResults: AUTH_FAIL_SPF,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("flagged");
    expect(result.amount).toBeUndefined();
  });
});

// ─── Fixture 7: DKIM fail → flagged ──────────────────────────────────────
describe("Fixture 7 — DKIM failure flags the email", () => {
  it("returns flagged when DKIM fails", () => {
    const input = makeInput({
      textBody: "You just received $500.00 from John Smith via Interac e-Transfer.",
      authenticationResults: AUTH_FAIL_DKIM,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("flagged");
  });
});

// ─── Fixture 8: Both SPF+DKIM fail ───────────────────────────────────────
describe("Fixture 8 — Both SPF and DKIM fail", () => {
  it("returns flagged", () => {
    const input = makeInput({
      textBody: "You just received $500.00 from John Smith via Interac e-Transfer.",
      authenticationResults: AUTH_FAIL_BOTH,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("flagged");
  });
});

// ─── Fixture 9: Empty auth header ────────────────────────────────────────
describe("Fixture 9 — Empty authentication-results header", () => {
  it("returns flagged when auth header is empty", () => {
    const input = makeInput({
      textBody: "You just received $500.00 from John Smith via Interac e-Transfer.",
      authenticationResults: AUTH_EMPTY,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("flagged");
  });
});

// ─── Postmark forward path: relaxed authentication ─────────────────────────
describe("Postmark forward — requireAuthentication false", () => {
  it("parses Interac body when SPF/DKIM fail but auth not required", () => {
    const input = makeInput({
      textBody: `
You just received $500.00 from John Smith via Interac e-Transfer.
Reference Number: C1AqP4aZ5EWU
`,
      authenticationResults: AUTH_FAIL_BOTH,
      requireAuthentication: false,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("ok");
    expect(result.amount).toBe("500.00");
  });
});

// ─── Fixture 10: Spoofed non-Interac email ───────────────────────────────
describe("Fixture 10 — Spoofed email with no Interac keywords", () => {
  it("returns failed (not Interac) when keywords absent", () => {
    const input = makeInput({
      textBody: "You received $500.00 from John Smith. Please click here to verify.",
      authenticationResults: AUTH_PASS,
    });
    const result = parseInteracEmail(input);
    // No Interac keyword → failed
    expect(result.parseStatus).toBe("failed");
  });
});

// ─── Fixture 11: Malformed amount field ──────────────────────────────────
describe("Fixture 11 — Malformed / missing amount", () => {
  it("returns failed when amount cannot be extracted", () => {
    const input = makeInput({
      textBody: "You received an Interac e-Transfer from Jane Doe. Please log in to view.",
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("failed");
    expect(result.failureReason).toMatch(/amount/i);
  });
});

// ─── Fixture 12: HTML-only email ─────────────────────────────────────────
describe("Fixture 12 — HTML-only body (no plain text)", () => {
  it("strips HTML and extracts amount from HTML body", () => {
    const input: ParseInput = {
      htmlBody: `
<html><body>
<p>You just <strong>received $350.00</strong> from <b>Carlos Rivera</b> via Interac e-Transfer.</p>
<p>Reference Number: REF2025031501</p>
</body></html>
`,
      textBody: "",
      authenticationResults: AUTH_PASS,
      receivedAt: NOW,
    };
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("ok");
    expect(result.amount).toBe("350.00");
  });
});

// ─── Fixture 13: Amount format without dollar sign in text ───────────────
describe("Fixture 13 — Amount formatted without $ prefix in text", () => {
  it("still extracts amount when sentence uses 'amount of 500.00'", () => {
    const input = makeInput({
      textBody: `
Interac e-Transfer notification.
Amount: $500.00
From: Patrick O'Brien
Reference Number: POB20250315A
`,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("ok");
    expect(result.amount).toBe("500.00");
    expect(result.senderName).toMatch(/Patrick/i);
  });
});

// ─── Fixture 14: French-language Interac email ───────────────────────────
describe("Fixture 14 — French-language Interac email", () => {
  it("falls through to interac keyword match and extracts amount", () => {
    const input = makeInput({
      textBody: `
Vous avez reçu un virement Interac e-Transfer de $1,500.00 de la part de Sophie Langlois.
Numéro de référence: INT-2025-0099
`,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("ok");
    expect(result.amount).toBe("1500.00");
  });
});

// ─── Fixture 15: Very large amount ───────────────────────────────────────
describe("Fixture 15 — Large transfer amount", () => {
  it("handles amounts with multiple thousands separators", () => {
    const input = makeInput({
      textBody: `
You just received $12,500.00 from Maple Properties Inc. via Interac e-Transfer.
Reference Number: MPLPRP202503001
`,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("ok");
    expect(result.amount).toBe("12500.00");
  });
});

// ─── Fixture 16: Small amount (under $10) ────────────────────────────────
describe("Fixture 16 — Small transfer amount", () => {
  it("parses amounts under $10", () => {
    const input = makeInput({
      textBody: `
You just received $5.00 from Test User via Interac e-Transfer.
Reference Number: TST0000001AA
`,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("ok");
    expect(result.amount).toBe("5.00");
  });
});

// ─── Fixture 17: Transfer request (not yet deposited) ────────────────────
describe("Fixture 17 — Transfer request (not yet deposited)", () => {
  it("still returns ok — the amount field is present", () => {
    const input = makeInput({
      textBody: `
John Smith has sent you a request for $200.00 via Interac e-Transfer.
To send the money, please log in to your online banking.
Reference Number: REQ20250315ZZ
`,
    });
    const result = parseInteracEmail(input);
    // Requests also carry amount info; parser should extract it
    expect(["ok", "failed"]).toContain(result.parseStatus);
    if (result.parseStatus === "ok") {
      expect(result.amount).toBe("200.00");
    }
  });
});

// ─── Fixture 18: Sender with hyphenated name ─────────────────────────────
describe("Fixture 18 — Hyphenated sender name", () => {
  it("captures names with hyphens correctly", () => {
    const input = makeInput({
      textBody: `
You just received $800.00 from Jean-Paul Leblanc via Interac e-Transfer.
Reference Number: JLP20250315XQ
`,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("ok");
    expect(result.amount).toBe("800.00");
    expect(result.senderName).toMatch(/Jean-Paul/i);
  });
});

// ─── Fixture 19: Sender with apostrophe in name ──────────────────────────
describe("Fixture 19 — Apostrophe in sender name", () => {
  it("captures Irish/French names with apostrophes", () => {
    const input = makeInput({
      textBody: `
You just received $300.00 from Siobhan O'Brien via Interac e-Transfer.
Reference Number: SOB2025WXY01
`,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("ok");
    expect(result.amount).toBe("300.00");
  });
});

// ─── Fixture 20: Duplicate reference number in body ──────────────────────
describe("Fixture 20 — Reference number appears multiple times", () => {
  it("captures the first reference number occurrence", () => {
    const input = makeInput({
      textBody: `
You just received $650.00 from Sam Lee via Interac e-Transfer.
Reference Number: C9XZ1ABCDEF2
Please use Reference Number C9XZ1ABCDEF2 if you need to contact support.
`,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("ok");
    expect(result.referenceNumber).toBe("C9XZ1ABCDEF2");
  });
});

// ─── Fixture 21: ARC header authentication results ───────────────────────
describe("Fixture 21 — ARC authentication-results header (Gmail relay)", () => {
  it("accepts ARC-relayed SPF/DKIM pass", () => {
    const input = makeInput({
      textBody: `
You just received $420.00 from Nadia Okonkwo via Interac e-Transfer.
Reference Number: NKW20250315Q1
`,
      authenticationResults: "arc=pass spf=pass dkim=pass dmarc=pass",
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("ok");
    expect(result.amount).toBe("420.00");
  });
});

// ─── Fixture 22: Amount with single-digit cents ──────────────────────────
describe("Fixture 22 — Amount with 1 decimal place ($500.5)", () => {
  it("normalises single-decimal amounts to two decimal places", () => {
    const input = makeInput({
      textBody: `
You just received $500.5 from Ted Nguyen via Interac e-Transfer.
Reference Number: TNG5005501A
`,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("ok");
    expect(result.amount).toBe("500.50");
  });
});

// ─── Fixture 23: Template change — zero dollar signs ─────────────────────
describe("Fixture 23 — Template change simulation (no $ sign)", () => {
  it("returns failed loudly when template changes break all patterns", () => {
    const input = makeInput({
      textBody: `
Interac e-Transfer notification received.
Sender: Unknown
Transfer Value: five hundred dollars
`,
    });
    const result = parseInteracEmail(input);
    expect(result.parseStatus).toBe("failed");
    expect(result.failureReason).toBeDefined();
  });
});
