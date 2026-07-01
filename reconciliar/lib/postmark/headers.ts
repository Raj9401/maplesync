import type { PostmarkInboundEmail } from "./types";

const INTERAC_SENDER = "notify@payments.interac.ca";

function headerMap(
  headers: PostmarkInboundEmail["Headers"]
): Map<string, string> {
  const map = new Map<string, string>();
  for (const h of headers ?? []) {
    if (h.Name && h.Value) {
      map.set(h.Name.toLowerCase(), h.Value);
    }
  }
  return map;
}

/** Builds a single authentication-results string for the shared email parser. */
export function buildAuthenticationResults(
  headers: PostmarkInboundEmail["Headers"]
): string {
  const map = headerMap(headers);
  const parts: string[] = [];

  const authResults =
    map.get("authentication-results") ?? map.get("arc-authentication-results");
  if (authResults) parts.push(authResults);

  const receivedSpf = map.get("received-spf");
  if (receivedSpf && !authResults?.toLowerCase().includes("spf=")) {
    const spfPass = receivedSpf.toLowerCase().includes("pass");
    parts.push(`spf=${spfPass ? "pass" : "fail"}`);
  }

  return parts.join(" ");
}

export function extractFromEmail(payload: PostmarkInboundEmail): string {
  const fromFull = payload.FromFull?.Email?.trim();
  if (fromFull) return fromFull.toLowerCase();

  const match = payload.From.match(/<([^>]+)>/);
  if (match?.[1]) return match[1].trim().toLowerCase();

  return payload.From.trim().toLowerCase();
}

export function isInteracSender(fromEmail: string): boolean {
  return fromEmail === INTERAC_SENDER;
}

/**
 * Resolves the client's inbound token from MailboxHash or the local-part of To.
 */
export function resolveInboundToken(payload: PostmarkInboundEmail): string | null {
  if (payload.MailboxHash?.trim()) {
    return payload.MailboxHash.trim();
  }

  const toFull = payload.ToFull?.[0];
  if (toFull?.MailboxHash?.trim()) {
    return toFull.MailboxHash.trim();
  }

  const toAddress = toFull?.Email ?? payload.To;
  const localPart = toAddress.split("@")[0]?.trim();
  return localPart || null;
}

export function parseReceivedAt(payload: PostmarkInboundEmail): Date {
  const parsed = new Date(payload.Date);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}
