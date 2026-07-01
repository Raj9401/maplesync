import type { gmail_v1 } from "googleapis";

const INTERAC_SENDER = "notify@payments.interac.ca";

/**
 * Builds Gmail search query for Interac notification emails.
 * Gmail `after:` expects YYYY/MM/DD (UTC).
 */
export function buildInteracGmailQuery(afterDate?: Date): string {
  let query = `from:${INTERAC_SENDER}`;
  if (afterDate) {
    const y = afterDate.getUTCFullYear();
    const m = String(afterDate.getUTCMonth() + 1).padStart(2, "0");
    const d = String(afterDate.getUTCDate()).padStart(2, "0");
    query += ` after:${y}/${m}/${d}`;
  }
  return query;
}

export interface RawInteracEmail {
  messageId: string;
  headers: Record<string, string>;
  htmlBody: string;
  textBody: string;
  receivedAt: Date;
  authenticationResults: string;
}

/**
 * Fetches Interac emails from notify@payments.interac.ca for the given
 * Gmail client. Returns raw message data including authentication headers.
 *
 * @param gmail - Authenticated Gmail API client
 * @param afterDate - Only fetch messages received after this date (Gmail `after:` expects YYYY/MM/DD)
 */
export async function fetchInteracEmails(
  gmail: gmail_v1.Gmail,
  afterDate?: Date
): Promise<RawInteracEmail[]> {
  const query = buildInteracGmailQuery(afterDate);

  const listResponse = await gmail.users.messages.list({
    userId: "me",
    q: query,
    maxResults: 50,
  });

  const messageIds = listResponse.data.messages ?? [];
  if (messageIds.length === 0) return [];

  const emails: RawInteracEmail[] = [];

  for (const msg of messageIds) {
    if (!msg.id) continue;

    const fullMessage = await gmail.users.messages.get({
      userId: "me",
      id: msg.id,
      format: "full",
    });

    const parsed = parseGmailMessage(msg.id, fullMessage.data);
    if (parsed) {
      emails.push(parsed);
    }
  }

  return emails;
}

function parseGmailMessage(
  messageId: string,
  message: gmail_v1.Schema$Message
): RawInteracEmail | null {
  const headers = message.payload?.headers ?? [];
  const headerMap: Record<string, string> = {};

  for (const header of headers) {
    if (header.name && header.value) {
      headerMap[header.name.toLowerCase()] = header.value;
    }
  }

  const internalDate = message.internalDate;
  const receivedAt = internalDate
    ? new Date(parseInt(internalDate, 10))
    : new Date();

  const authResults =
    headerMap["authentication-results"] ??
    headerMap["arc-authentication-results"] ??
    "";

  const { htmlBody, textBody } = extractBodies(message.payload ?? undefined);

  return {
    messageId,
    headers: headerMap,
    htmlBody,
    textBody,
    receivedAt,
    authenticationResults: authResults,
  };
}

function extractBodies(payload?: gmail_v1.Schema$MessagePart): {
  htmlBody: string;
  textBody: string;
} {
  let htmlBody = "";
  let textBody = "";

  if (!payload) return { htmlBody, textBody };

  if (payload.mimeType === "text/html" && payload.body?.data) {
    htmlBody = Buffer.from(payload.body.data, "base64url").toString("utf8");
  } else if (payload.mimeType === "text/plain" && payload.body?.data) {
    textBody = Buffer.from(payload.body.data, "base64url").toString("utf8");
  }

  if (payload.parts) {
    for (const part of payload.parts) {
      const nested = extractBodies(part);
      if (nested.htmlBody && !htmlBody) htmlBody = nested.htmlBody;
      if (nested.textBody && !textBody) textBody = nested.textBody;
    }
  }

  return { htmlBody, textBody };
}

/**
 * Verifies SPF/DKIM/DMARC pass status from email authentication-results header.
 * Returns true only if SPF and DKIM both pass.
 */
export function verifyEmailAuthentication(authResults: string): boolean {
  if (!authResults) return false;

  const lowerResults = authResults.toLowerCase();
  const spfPass = lowerResults.includes("spf=pass");
  const dkimPass = lowerResults.includes("dkim=pass");

  return spfPass && dkimPass;
}
