import { NextResponse } from "next/server";
import { db } from "@/drizzle/db";
import { clients } from "@/drizzle/schema";
import { ingestInteracEmail } from "@/lib/email/ingestTransfer";
import {
  buildAuthenticationResults,
  extractFromEmail,
  isInteracSender,
  parseReceivedAt,
  resolveInboundToken,
} from "@/lib/postmark/headers";
import type { PostmarkInboundEmail } from "@/lib/postmark/types";
import { verifyPostmarkWebhook } from "@/lib/postmark/verifyWebhook";
import { eq } from "drizzle-orm";

const INTERAC_KEYWORDS = ["interac", "e-transfer", "etransfer"];

function bodyLooksLikeInterac(payload: PostmarkInboundEmail): boolean {
  const text = `${payload.TextBody ?? ""} ${payload.HtmlBody ?? ""}`.toLowerCase();
  return INTERAC_KEYWORDS.some((kw) => text.includes(kw));
}

/**
 * POST /api/webhooks/postmark
 * Postmark inbound webhook — receives forwarded Interac notification emails.
 */
export async function POST(request: Request) {
  if (!verifyPostmarkWebhook(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: PostmarkInboundEmail;
  try {
    payload = (await request.json()) as PostmarkInboundEmail;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!payload.MessageID) {
    return NextResponse.json({ error: "Missing MessageID" }, { status: 400 });
  }

  const inboundToken = resolveInboundToken(payload);
  if (!inboundToken) {
    console.warn("[postmark] No inbound token in recipient address");
    return NextResponse.json({ received: true, status: "ignored_no_token" });
  }

  const [client] = await db
    .select({
      id: clients.id,
      orgId: clients.orgId,
      isActive: clients.isActive,
    })
    .from(clients)
    .where(eq(clients.inboundToken, inboundToken))
    .limit(1);

  if (!client || !client.isActive) {
    console.warn(`[postmark] Unknown or inactive inbound token: ${inboundToken}`);
    return NextResponse.json({ received: true, status: "ignored_unknown_client" });
  }

  const fromEmail = extractFromEmail(payload);
  const fromInterac = isInteracSender(fromEmail);
  const looksLikeInterac = bodyLooksLikeInterac(payload);

  if (!fromInterac && !looksLikeInterac) {
    console.warn(
      `[postmark] Rejected non-Interac email from ${fromEmail} for client ${client.id}`
    );
    return NextResponse.json({ received: true, status: "ignored_not_interac" });
  }

  const authResults = buildAuthenticationResults(payload.Headers);
  const receivedAt = parseReceivedAt(payload);
  const rawEmailId = `postmark:${payload.MessageID}`;

  const result = await ingestInteracEmail(db, {
    orgId: client.orgId,
    clientId: client.id,
    rawEmailId,
    htmlBody: payload.HtmlBody ?? "",
    textBody: payload.TextBody ?? payload.StrippedTextReply ?? "",
    authenticationResults: authResults,
    receivedAt,
    ingestionSource: "postmark",
    // Gmail forwards to Postmark often break SPF/DKIM; still parse trusted Interac content.
    relaxAuthentication: true,
  });

  if (result.status === "ignored") {
    console.warn(
      `[postmark] Parse ignored for ${rawEmailId}: ${result.reason}`
    );
  } else if (result.status === "created") {
    console.log(
      `[postmark] Ingested transfer ${result.transferId} (${result.parseStatus}) for client ${client.id}`
    );
  }

  return NextResponse.json({
    received: true,
    status: result.status,
    ...(result.status === "ignored" ? { reason: result.reason } : {}),
  });
}
