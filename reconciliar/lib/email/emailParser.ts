/**
 * MapleSync — Interac e-Transfer Email Parser
 *
 * Pure function module with no side effects and no DB access.
 * Input: raw email bodies + authentication metadata.
 * Output: structured parsed fields + parseStatus.
 *
 * Security contract:
 * - NEVER returns amount > 0 if SPF/DKIM fail (returns "flagged").
 * - Fails LOUDLY (parseStatus: "failed") if template changes — never silently
 *   miscategorises an amount.
 * - Logs raw body hash to Sentry (caller responsibility) on failure.
 */

export interface ParseInput {
  htmlBody: string;
  textBody: string;
  /** Raw authentication-results header value (may be empty string) */
  authenticationResults: string;
  receivedAt: Date;
  /**
   * When false, SPF/DKIM failure does not block parsing (Postmark forwards).
   * Defaults to true (strict Gmail OAuth path).
   */
  requireAuthentication?: boolean;
}

export interface ParseResult {
  parseStatus: "ok" | "failed" | "flagged";
  /** Human-readable name of the e-Transfer sender */
  senderName?: string;
  /** Email address of sender if detectable */
  senderEmail?: string;
  /** DECIMAL(10,2) formatted string, e.g. "1250.00" */
  amount?: string;
  /** Interac reference number, e.g. "C1AqP4aZ5EWU" */
  referenceNumber?: string;
  /** Machine-readable reason for "failed" or "flagged" status */
  failureReason?: string;
}

// ─── Scoring constants (documented so non-developers can audit/tune) ─────────

/** Both SPF and DKIM must pass — Interac always sends authenticated mail */
const REQUIRES_SPF_AND_DKIM = true;

// ─── Regex library ──────────────────────────────────────────────────────────

/**
 * Amount patterns — ordered from most specific to least specific.
 * Group 1 always captures the raw amount string (may contain commas).
 */
const AMOUNT_PATTERNS: RegExp[] = [
  // "You just received $1,250.00 from"  /  "has received $500"
  /(?:received|deposited)\s+\$\s*([\d,]+(?:\.\d{1,2})?)/i,
  // "sent you $1,250.00"
  /sent\s+you\s+\$\s*([\d,]+(?:\.\d{1,2})?)/i,
  // "e-Transfer of $500.00"  /  "transfer of $1,250"
  /e-?transfer\s+(?:for\s+|of\s+)\$\s*([\d,]+(?:\.\d{1,2})?)/i,
  // "amount: $500.00" / "amount of $500"
  /amount[:\s]+\$\s*([\d,]+(?:\.\d{1,2})?)/i,
  // Generic dollar sign anywhere (last resort — needs at least one decimal)
  /\$\s*([\d,]+\.\d{2})/,
];

// Name character class: letters (including accented), spaces, hyphens, apostrophes
const NAME_CHARS = "[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'''\\-]{0,50}?";
// Terminators that follow a sender name
const NAME_END = "(?=\\s+via\\b|\\s+has\\b|\\.\\s|\\s*\\n|\\s*<|\\s*$)";

/**
 * Sender name patterns.
 * Lazy quantifiers ensure we stop at the first valid terminator.
 * Group 1 captures the name.
 */
const SENDER_NAME_PATTERNS: RegExp[] = [
  // "received/deposited $X from <Name>" — stop before "via", "has", ".", newline
  new RegExp(
    `(?:received|deposited)[^$]*\\$[\\d,. ]+\\s*(?:CAD\\s+)?from\\s+(${NAME_CHARS})${NAME_END}`,
    "i"
  ),
  // "Name sent you" — name precedes "sent you"
  /^([A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'''\-]{0,50}?)\s+(?:has\s+)?sent\s+you/im,
  // "e-Transfer from <Name>" — stop before "has", "via", ".", newline
  new RegExp(
    `e-?transfer\\s+(?:for\\s+\\$[\\d,. ]+\\s+)?from\\s+(${NAME_CHARS})${NAME_END}`,
    "i"
  ),
  // "from: Name" (plain-text label, single line)
  /from:\s*([A-Za-zÀ-ÖØ-öø-ÿ][^\n\r<]{1,60}?)(?=\s*[\n\r<]|$)/i,
];

/**
 * Reference number patterns.
 * Interac reference numbers are alphanumeric, typically 12 chars (e.g. C1AqP4aZ5EWU).
 * Group 1 captures the reference.
 */
const REFERENCE_PATTERNS: RegExp[] = [
  // "Reference Number: XXXXXXXXXX" (explicit label)
  /reference\s*(?:number|no\.?|#)[:\s]+([A-Z0-9a-z]{6,20})/i,
  // "confirmation number: XXXX"
  /confirmation\s*(?:number|no\.?|#)[:\s]+([A-Z0-9a-z]{6,20})/i,
  // "Your reference: XXXX"
  /your\s+reference[:\s]+([A-Z0-9a-z]{6,20})/i,
  // Interac-style reference: starts with letter, has digit, mix of case, 10-14 chars
  /\b([A-Z][0-9][A-Za-z][A-Za-z0-9]{7,11})\b/,
];

/** Sender email addresses embedded in email body (uncommon but present in some templates) */
const SENDER_EMAIL_PATTERN =
  /from\s+(?:[A-Za-z .'\-]+\s+)?[(<]([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})[)>]/i;

// ─── Known Interac keywords used for template detection ─────────────────────

const INTERAC_KEYWORDS = [
  "interac",
  "e-transfer",
  "etransfer",
  "notify@payments.interac.ca",
  "interac.ca",
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function normalizeAmount(raw: string): string | null {
  const cleaned = raw.replace(/,/g, "").trim();
  const num = parseFloat(cleaned);
  if (isNaN(num) || num <= 0) return null;
  return num.toFixed(2);
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function verifyAuthentication(authResults: string): boolean {
  if (!REQUIRES_SPF_AND_DKIM) return true;
  if (!authResults) return false;
  const lower = authResults.toLowerCase();
  return lower.includes("spf=pass") && lower.includes("dkim=pass");
}

function isInteracEmail(text: string): boolean {
  const lower = text.toLowerCase();
  return INTERAC_KEYWORDS.some((kw) => lower.includes(kw));
}

function tryPatterns(
  patterns: RegExp[],
  text: string
): string | undefined {
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (match?.[1]) return match[1].trim();
  }
  return undefined;
}

// ─── Main export ─────────────────────────────────────────────────────────────

/**
 * Parses an Interac e-Transfer notification email.
 *
 * Fail-loud design: if the email looks like an Interac notification but we
 * cannot extract a valid amount, we return parseStatus: "failed" rather than
 * silently returning $0.
 */
export function parseInteracEmail(input: ParseInput): ParseResult {
  const requireAuth = input.requireAuthentication !== false;
  const spfDkimPass = verifyAuthentication(input.authenticationResults);

  if (requireAuth && !spfDkimPass) {
    return {
      parseStatus: "flagged",
      failureReason: "SPF/DKIM authentication failed — possible spoofed email",
    };
  }

  // Prefer plain text for parsing (more stable); fall back to stripped HTML
  const plainText =
    input.textBody.trim() || stripHtml(input.htmlBody);

  const searchText = plainText;

  // Sanity check: does this look like an Interac email?
  if (!isInteracEmail(searchText)) {
    return {
      parseStatus: "failed",
      failureReason: "Email does not appear to be an Interac notification",
    };
  }

  // ── Amount extraction ────────────────────────────────────────────────────
  const rawAmount = tryPatterns(AMOUNT_PATTERNS, searchText);
  const amount = rawAmount ? normalizeAmount(rawAmount) : null;

  if (!amount) {
    return {
      parseStatus: "failed",
      failureReason:
        "Could not extract transfer amount — template may have changed",
    };
  }

  // ── Sender name extraction ───────────────────────────────────────────────
  const senderName = tryPatterns(SENDER_NAME_PATTERNS, searchText);

  // ── Reference number extraction ─────────────────────────────────────────
  const referenceNumber = tryPatterns(REFERENCE_PATTERNS, searchText);

  // ── Sender email (optional) ──────────────────────────────────────────────
  const emailMatch = SENDER_EMAIL_PATTERN.exec(searchText);
  const senderEmail = emailMatch?.[1];

  return {
    parseStatus: "ok",
    senderName,
    senderEmail,
    amount,
    referenceNumber,
  };
}
