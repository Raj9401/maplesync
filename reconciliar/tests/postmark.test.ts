import { describe, it, expect, afterEach } from "vitest";
import {
  buildAuthenticationResults,
  extractFromEmail,
  isInteracSender,
  resolveInboundToken,
  parseReceivedAt,
} from "@/lib/postmark/headers";
import type { PostmarkInboundEmail } from "@/lib/postmark/types";
import { verifyPostmarkWebhook } from "@/lib/postmark/verifyWebhook";

const SAMPLE_INTERAC_BODY = `
You just received $250.00 from Jane Tenant via Interac e-Transfer.
Reference Number: C1AqP4aZ5EWU
`;

function makePayload(
  overrides: Partial<PostmarkInboundEmail> = {}
): PostmarkInboundEmail {
  return {
    From: "notify@payments.interac.ca",
    FromFull: {
      Email: "notify@payments.interac.ca",
      Name: "Interac",
      MailboxHash: "",
    },
    To: "abc123token@inbound.postmarkapp.com",
    ToFull: [
      {
        Email: "abc123token@inbound.postmarkapp.com",
        Name: "",
        MailboxHash: "abc123token",
      },
    ],
    MessageID: "msg-001",
    Date: "2025-06-01T12:00:00Z",
    TextBody: SAMPLE_INTERAC_BODY,
    Headers: [
      {
        Name: "Authentication-Results",
        Value: "spf=pass dkim=pass dmarc=pass",
      },
    ],
    ...overrides,
  };
}

describe("postmark headers", () => {
  it("extracts inbound token from MailboxHash", () => {
    const payload = makePayload({ MailboxHash: "mytoken42" });
    expect(resolveInboundToken(payload)).toBe("mytoken42");
  });

  it("extracts inbound token from ToFull local part", () => {
    const payload = makePayload({
      MailboxHash: undefined,
      ToFull: [
        {
          Email: "xyz789@inbound.reconciliar.com",
          Name: "",
          MailboxHash: "xyz789",
        },
      ],
    });
    expect(resolveInboundToken(payload)).toBe("xyz789");
  });

  it("detects Interac sender", () => {
    expect(isInteracSender("notify@payments.interac.ca")).toBe(true);
    expect(isInteracSender("user@gmail.com")).toBe(false);
  });

  it("extracts from email from FromFull", () => {
    expect(extractFromEmail(makePayload())).toBe(
      "notify@payments.interac.ca"
    );
  });

  it("builds authentication results from headers", () => {
    const result = buildAuthenticationResults(makePayload().Headers);
    expect(result).toContain("spf=pass");
    expect(result).toContain("dkim=pass");
  });

  it("parses received date", () => {
    const d = parseReceivedAt(makePayload());
    expect(d.toISOString()).toBe("2025-06-01T12:00:00.000Z");
  });
});

describe("verifyPostmarkWebhook", () => {
  const originalEnv = process.env;

  afterEach(() => {
    process.env = originalEnv;
  });

  it("allows requests in dev when webhook auth is not configured", () => {
    process.env = { ...originalEnv, NODE_ENV: "development" };
    delete process.env.POSTMARK_WEBHOOK_USER;
    delete process.env.POSTMARK_WEBHOOK_PASSWORD;

    const req = new Request("http://localhost/api/webhooks/postmark", {
      method: "POST",
    });
    expect(verifyPostmarkWebhook(req)).toBe(true);
  });

  it("rejects production requests without basic auth when configured", () => {
    process.env = {
      ...originalEnv,
      NODE_ENV: "production",
      POSTMARK_WEBHOOK_USER: "postmark",
      POSTMARK_WEBHOOK_PASSWORD: "secret",
    };

    const req = new Request("http://localhost/api/webhooks/postmark", {
      method: "POST",
    });
    expect(verifyPostmarkWebhook(req)).toBe(false);
  });

  it("accepts valid basic auth", () => {
    process.env = {
      ...originalEnv,
      NODE_ENV: "production",
      POSTMARK_WEBHOOK_USER: "postmark",
      POSTMARK_WEBHOOK_PASSWORD: "secret",
    };

    const credentials = Buffer.from("postmark:secret").toString("base64");
    const req = new Request("http://localhost/api/webhooks/postmark", {
      method: "POST",
      headers: { Authorization: `Basic ${credentials}` },
    });
    expect(verifyPostmarkWebhook(req)).toBe(true);
  });
});
