/**
 * MapleSync — Fuzzy Matching Engine (Phase 5)
 *
 * Pure module: no database access. Pass transfers + invoices in, get proposals out.
 * Persistence is handled separately by lib/matching/persistProposals.ts.
 */

export type ConfidenceLevel = "high" | "review" | "low";
export type MatchType = "single" | "combined";

export interface MatchSignal {
  name: string;
  points: number;
  detail: string;
}

export interface TransferInput {
  id: string;
  senderName: string | null;
  amount: string;
  referenceNumber: string | null;
}

export interface InvoiceInput {
  id: string;
  customerName: string | null;
  amountDue: string;
  /** Cached memo/notes from QBO for reference-number lookup */
  memoNotes: string | null;
}

export interface MatchProposalResult {
  transferIds: string[];
  invoiceIds: string[];
  confidenceScore: number;
  confidenceLevel: ConfidenceLevel;
  matchType: MatchType;
  matchReason: {
    signals: MatchSignal[];
    summary: string;
    matchType: MatchType;
    confidenceLevel: ConfidenceLevel;
  };
}

// ─── Scoring constants (auditable by non-developers) ───────────────────────

/** Exact amount match on a single invoice — primary reconciliation signal */
export const SCORE_EXACT_AMOUNT_SINGLE = 50;

/** Combined invoices sum to transfer amount — harder match, slightly lower base */
export const SCORE_COMBINED_AMOUNT = 45;

/** Sender name exactly matches QBO customer name after normalization */
export const SCORE_NAME_EXACT = 40;

/** Both names share a significant token (e.g. same last name) */
export const SCORE_NAME_TOKEN = 25;

/** Levenshtein similarity above threshold — handles "J Smith" vs "John Smith" */
export const SCORE_NAME_FUZZY = 15;

/** Fuzzy name match threshold (normalized similarity 0–1) */
export const FUZZY_NAME_THRESHOLD = 0.7;

/** Interac reference found in invoice memo/notes — near-certain match */
export const SCORE_REFERENCE_IN_MEMO = 50;

/** Amount tolerance for combined-payment subset sum ($0.01) */
export const AMOUNT_TOLERANCE_CENTS = 1;

/** Max open invoices considered per client (guards combinatorial explosion) */
export const MAX_INVOICES_FOR_MATCHING = 50;

/** Combined payment: min/max invoices in a combination */
export const COMBO_MIN_SIZE = 2;
export const COMBO_MAX_SIZE = 4;

/** Confidence thresholds */
export const THRESHOLD_HIGH = 85;
export const THRESHOLD_REVIEW = 60;

// ─── Helpers ───────────────────────────────────────────────────────────────

function parseAmount(value: string): number {
  return Math.round(parseFloat(value) * 100);
}

function amountsEqual(a: string, b: string): boolean {
  return parseAmount(a) === parseAmount(b);
}

function sumWithinTolerance(
  invoiceAmounts: number[],
  targetCents: number
): boolean {
  const sum = invoiceAmounts.reduce((s, n) => s + n, 0);
  return Math.abs(sum - targetCents) <= AMOUNT_TOLERANCE_CENTS;
}

function normalizeName(name: string): string {
  return name.toLowerCase().trim().replace(/\s+/g, " ");
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i]![0] = i;
  for (let j = 0; j <= n; j++) dp[0]![j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i]![j] = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + cost
      );
    }
  }
  return dp[m]![n]!;
}

function normalizedSimilarity(a: string, b: string): number {
  const na = normalizeName(a);
  const nb = normalizeName(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const maxLen = Math.max(na.length, nb.length);
  return 1 - levenshtein(na, nb) / maxLen;
}

function nameTokens(name: string): string[] {
  return normalizeName(name)
    .split(" ")
    .filter((t) => t.length >= 2);
}

function scoreNameMatch(
  senderName: string | null,
  customerName: string | null
): MatchSignal | null {
  if (!senderName || !customerName) return null;

  const ns = normalizeName(senderName);
  const nc = normalizeName(customerName);

  if (ns === nc) {
    return {
      name: "name_exact",
      points: SCORE_NAME_EXACT,
      detail: `Sender name "${senderName}" exactly matches customer "${customerName}"`,
    };
  }

  const senderTokens = nameTokens(senderName);
  const customerTokens = nameTokens(customerName);
  const shared = senderTokens.filter((t) => customerTokens.includes(t));
  if (shared.length > 0) {
    return {
      name: "name_token",
      points: SCORE_NAME_TOKEN,
      detail: `Shared name token "${shared[0]}" between sender and customer`,
    };
  }

  const sim = normalizedSimilarity(senderName, customerName);
  if (sim >= FUZZY_NAME_THRESHOLD) {
    const pct = Math.round(sim * 100);
    return {
      name: "name_fuzzy",
      points: SCORE_NAME_FUZZY,
      detail: `Sender name "${senderName}" is ${pct}% similar to customer "${customerName}"`,
    };
  }

  return null;
}

function scoreReferenceMatch(
  referenceNumber: string | null,
  memoNotes: string | null
): MatchSignal | null {
  if (!referenceNumber || !memoNotes) return null;
  if (memoNotes.toLowerCase().includes(referenceNumber.toLowerCase())) {
    return {
      name: "reference_in_memo",
      points: SCORE_REFERENCE_IN_MEMO,
      detail: `Reference "${referenceNumber}" found in invoice memo/notes`,
    };
  }
  return null;
}

function bestNameSignalForInvoices(
  senderName: string | null,
  invoices: InvoiceInput[]
): MatchSignal | null {
  let best: MatchSignal | null = null;
  for (const inv of invoices) {
    const signal = scoreNameMatch(senderName, inv.customerName);
    if (signal && (!best || signal.points > best.points)) {
      best = signal;
    }
  }
  return best;
}

function bestReferenceSignalForInvoices(
  referenceNumber: string | null,
  invoices: InvoiceInput[]
): MatchSignal | null {
  for (const inv of invoices) {
    const signal = scoreReferenceMatch(referenceNumber, inv.memoNotes);
    if (signal) return signal;
  }
  return null;
}

function computeConfidenceLevel(score: number): ConfidenceLevel {
  if (score >= THRESHOLD_HIGH) return "high";
  if (score >= THRESHOLD_REVIEW) return "review";
  return "low";
}

function buildSummary(signals: MatchSignal[], matchType: MatchType): string {
  const parts = signals.map((s) => {
    if (s.name === "exact_amount") return "Exact amount match";
    if (s.name === "combined_amount") return "Combined invoice amounts match transfer";
    return s.detail;
  });
  if (matchType === "combined") {
    parts.unshift("Combined payment match");
  }
  return parts.join("; ") + ".";
}

function buildProposal(
  transfer: TransferInput,
  matchedInvoices: InvoiceInput[],
  matchType: MatchType,
  amountSignal: MatchSignal
): MatchProposalResult {
  const signals: MatchSignal[] = [amountSignal];

  const nameSignal = bestNameSignalForInvoices(
    transfer.senderName,
    matchedInvoices
  );
  if (nameSignal) signals.push(nameSignal);

  const refSignal = bestReferenceSignalForInvoices(
    transfer.referenceNumber,
    matchedInvoices
  );
  if (refSignal) signals.push(refSignal);

  const confidenceScore = Math.min(
    100,
    signals.reduce((sum, s) => sum + s.points, 0)
  );
  const confidenceLevel = computeConfidenceLevel(confidenceScore);

  return {
    transferIds: [transfer.id],
    invoiceIds: matchedInvoices.map((i) => i.id),
    confidenceScore,
    confidenceLevel,
    matchType,
    matchReason: {
      signals,
      summary: buildSummary(signals, matchType),
      matchType,
      confidenceLevel,
    },
  };
}

/** Enumerate index combinations of size minSize..maxSize */
function indexCombinations(
  n: number,
  minSize: number,
  maxSize: number
): number[][] {
  const results: number[][] = [];
  const maxK = Math.min(maxSize, n);

  function helper(start: number, combo: number[]) {
    if (combo.length >= minSize) {
      results.push([...combo]);
    }
    if (combo.length >= maxK) return;
    for (let i = start; i < n; i++) {
      combo.push(i);
      helper(i + 1, combo);
      combo.pop();
    }
  }

  helper(0, []);
  return results;
}

function findCombinedMatches(
  transfer: TransferInput,
  openInvoices: InvoiceInput[]
): MatchProposalResult[] {
  const targetCents = parseAmount(transfer.amount);
  const proposals: MatchProposalResult[] = [];
  const seenKey = new Set<string>();

  for (const combo of indexCombinations(
    openInvoices.length,
    COMBO_MIN_SIZE,
    COMBO_MAX_SIZE
  )) {
    const invs = combo.map((i) => openInvoices[i]!);
    const amounts = invs.map((i) => parseAmount(i.amountDue));

    if (!sumWithinTolerance(amounts, targetCents)) continue;

    const key = invs
      .map((i) => i.id)
      .sort()
      .join(",");
    if (seenKey.has(key)) continue;
    seenKey.add(key);

    const amountSignal: MatchSignal = {
      name: "combined_amount",
      points: SCORE_COMBINED_AMOUNT,
      detail: `${invs.length} invoices sum to $${(targetCents / 100).toFixed(2)}`,
    };

    proposals.push(buildProposal(transfer, invs, "combined", amountSignal));
  }

  return proposals.sort((a, b) => b.confidenceScore - a.confidenceScore);
}

/**
 * Generates match proposals for one transfer against open invoices.
 * May return multiple proposals (e.g. several combined-payment options).
 */
export function matchTransferToInvoices(
  transfer: TransferInput,
  openInvoices: InvoiceInput[]
): MatchProposalResult[] {
  if (openInvoices.length === 0) return [];
  if (openInvoices.length > MAX_INVOICES_FOR_MATCHING) {
    openInvoices = openInvoices.slice(0, MAX_INVOICES_FOR_MATCHING);
  }

  const proposals: MatchProposalResult[] = [];

  // 1. Single-invoice exact amount matches
  const exactMatches = openInvoices.filter((inv) =>
    amountsEqual(transfer.amount, inv.amountDue)
  );

  if (exactMatches.length === 1) {
    const amountSignal: MatchSignal = {
      name: "exact_amount",
      points: SCORE_EXACT_AMOUNT_SINGLE,
      detail: `Transfer amount $${transfer.amount} exactly matches invoice balance`,
    };
    proposals.push(
      buildProposal(transfer, [exactMatches[0]!], "single", amountSignal)
    );
  } else if (exactMatches.length > 1) {
    // Multiple invoices with same amount — disambiguate with name/reference per invoice
    for (const inv of exactMatches) {
      const amountSignal: MatchSignal = {
        name: "exact_amount",
        points: SCORE_EXACT_AMOUNT_SINGLE,
        detail: `Transfer amount $${transfer.amount} matches invoice balance (multiple candidates)`,
      };
      proposals.push(buildProposal(transfer, [inv], "single", amountSignal));
    }
    proposals.sort((a, b) => b.confidenceScore - a.confidenceScore);
  }

  // 2. Combined payment matches (only if no high-confidence single match)
  const hasHighSingle = proposals.some((p) => p.confidenceLevel === "high");
  if (!hasHighSingle) {
    const combined = findCombinedMatches(transfer, openInvoices);
    proposals.push(...combined);
  }

  // Deduplicate by invoice set, keep highest score
  const byKey = new Map<string, MatchProposalResult>();
  for (const p of proposals) {
    const key = p.invoiceIds.slice().sort().join(",");
    const existing = byKey.get(key);
    if (!existing || p.confidenceScore > existing.confidenceScore) {
      byKey.set(key, p);
    }
  }

  return Array.from(byKey.values()).sort(
    (a, b) => b.confidenceScore - a.confidenceScore
  );
}

/**
 * Batch match: one transfer at a time against the same invoice pool.
 */
export function matchTransfersToInvoices(
  transfers: TransferInput[],
  openInvoices: InvoiceInput[]
): MatchProposalResult[] {
  const all: MatchProposalResult[] = [];
  for (const transfer of transfers) {
    all.push(...matchTransferToInvoices(transfer, openInvoices));
  }
  return all;
}

export function getConfidenceLabel(level: ConfidenceLevel): string {
  switch (level) {
    case "high":
      return "High confidence — one-click confirm";
    case "review":
      return "Review suggested match";
    case "low":
      return "Low confidence — manual selection required";
  }
}
