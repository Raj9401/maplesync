import { createHash } from "crypto";
import { and, eq } from "drizzle-orm";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "@/drizzle/schema";
import { parseInteracEmail } from "@/lib/email/emailParser";
import { verifyEmailAuthentication } from "@/lib/gmail/fetch";

type Db = NeonHttpDatabase<typeof schema>;

export type IngestionSource = "gmail" | "postmark";

export interface IngestInteracEmailInput {
  orgId: string;
  clientId: string;
  rawEmailId: string;
  htmlBody: string;
  textBody: string;
  authenticationResults: string;
  receivedAt: Date;
  ingestionSource: IngestionSource;
  /** When true, parse even if SPF/DKIM fail (Postmark forwards often break auth). */
  relaxAuthentication?: boolean;
}

export type IngestResult =
  | { status: "created"; transferId: string; parseStatus: string }
  | { status: "duplicate" }
  | { status: "ignored"; reason: string };

export async function ingestInteracEmail(
  db: Db,
  input: IngestInteracEmailInput
): Promise<IngestResult> {
  const existing = await db
    .select({ id: schema.incomingTransfers.id })
    .from(schema.incomingTransfers)
    .where(
      and(
        eq(schema.incomingTransfers.orgId, input.orgId),
        eq(schema.incomingTransfers.rawEmailId, input.rawEmailId)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    return { status: "duplicate" };
  }

  const spfDkimPass = verifyEmailAuthentication(input.authenticationResults);
  const bodyToHash = input.htmlBody || input.textBody;
  const rawBodyHash = createHash("sha256").update(bodyToHash).digest("hex");

  const parsed = parseInteracEmail({
    htmlBody: input.htmlBody,
    textBody: input.textBody,
    authenticationResults: input.authenticationResults,
    receivedAt: input.receivedAt,
    requireAuthentication: !input.relaxAuthentication,
  });

  if (parsed.parseStatus === "failed") {
    return { status: "ignored", reason: parsed.failureReason ?? "parse failed" };
  }

  const [inserted] = await db
    .insert(schema.incomingTransfers)
    .values({
      orgId: input.orgId,
      clientId: input.clientId,
      rawEmailId: input.rawEmailId,
      senderName: parsed.senderName ?? null,
      senderEmail: parsed.senderEmail ?? null,
      amount: parsed.amount ?? "0.00",
      referenceNumber: parsed.referenceNumber ?? null,
      receivedAt: input.receivedAt,
      parseStatus: parsed.parseStatus,
      spfDkimPass,
      rawBodyHash,
      ingestionSource: input.ingestionSource,
    })
    .returning({ id: schema.incomingTransfers.id });

  return {
    status: "created",
    transferId: inserted!.id,
    parseStatus: parsed.parseStatus,
  };
}
