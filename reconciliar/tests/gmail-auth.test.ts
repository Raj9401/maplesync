import { describe, it, expect } from "vitest";
import { verifyEmailAuthentication } from "@/lib/gmail/fetch";

describe("verifyEmailAuthentication", () => {
  it("returns true when both SPF and DKIM pass", () => {
    const header =
      "mx.google.com; dkim=pass header.i=@payments.interac.ca; spf=pass (google.com: domain of notify@payments.interac.ca) smtp.mailfrom=notify@payments.interac.ca; dmarc=pass";
    expect(verifyEmailAuthentication(header)).toBe(true);
  });

  it("returns false when SPF fails", () => {
    const header =
      "mx.google.com; dkim=pass header.i=@payments.interac.ca; spf=fail (domain mismatch) smtp.mailfrom=attacker@evil.com; dmarc=fail";
    expect(verifyEmailAuthentication(header)).toBe(false);
  });

  it("returns false when DKIM fails", () => {
    const header =
      "mx.google.com; dkim=fail (bad signature) header.i=@payments.interac.ca; spf=pass smtp.mailfrom=notify@payments.interac.ca";
    expect(verifyEmailAuthentication(header)).toBe(false);
  });

  it("returns false when both fail", () => {
    const header =
      "mx.google.com; dkim=fail; spf=fail; dmarc=fail";
    expect(verifyEmailAuthentication(header)).toBe(false);
  });

  it("returns false for empty string", () => {
    expect(verifyEmailAuthentication("")).toBe(false);
  });

  it("handles softfail as not passing", () => {
    const header =
      "mx.google.com; dkim=pass; spf=softfail smtp.mailfrom=notify@payments.interac.ca";
    expect(verifyEmailAuthentication(header)).toBe(false);
  });

  it("is case-insensitive", () => {
    const header =
      "mx.google.com; DKIM=PASS header.i=@payments.interac.ca; SPF=PASS smtp.mailfrom=notify@payments.interac.ca";
    expect(verifyEmailAuthentication(header)).toBe(true);
  });

  it("handles multiple dkim entries (at least one passes)", () => {
    const header =
      "mx.google.com; dkim=fail header.i=@other.com; dkim=pass header.i=@payments.interac.ca; spf=pass";
    expect(verifyEmailAuthentication(header)).toBe(true);
  });
});
