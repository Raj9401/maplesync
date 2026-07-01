import { describe, it, expect } from "vitest";
import { getInboundEmailAddress, getInboundDomain } from "@/lib/inbound/address";

describe("inbound address", () => {
  it("builds address with default Postmark dev domain", () => {
    const original = process.env.POSTMARK_INBOUND_DOMAIN;
    delete process.env.POSTMARK_INBOUND_DOMAIN;
    expect(getInboundEmailAddress("abc123")).toBe(
      "abc123@inbound.postmarkapp.com"
    );
    if (original) process.env.POSTMARK_INBOUND_DOMAIN = original;
  });

  it("uses POSTMARK_INBOUND_DOMAIN when set", () => {
    process.env.POSTMARK_INBOUND_DOMAIN = "inbound.reconciliar.com";
    expect(getInboundEmailAddress("tok")).toBe("tok@inbound.reconciliar.com");
    expect(getInboundDomain()).toBe("inbound.reconciliar.com");
    delete process.env.POSTMARK_INBOUND_DOMAIN;
  });
});
