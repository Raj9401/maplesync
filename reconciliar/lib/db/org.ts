import { db } from "@/drizzle/db";
import { organizations } from "@/drizzle/schema";
import { eq } from "drizzle-orm";

/**
 * Resolves a Clerk organization ID (e.g. "org_xxxx") to the internal DB UUID.
 *
 * If the org row doesn't exist yet (webhook may not have fired), it is
 * auto-created so OAuth callbacks and API routes never hard-fail.
 *
 * @param clerkOrgId  - The org_xxx string from Clerk JWT
 * @param orgName     - Display name to use if creating a new row (optional)
 * @returns           - The internal UUID from organizations.id
 */
export async function getOrCreateDbOrgId(
  clerkOrgId: string,
  orgName?: string
): Promise<string> {
  const existing = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.clerkOrgId, clerkOrgId))
    .limit(1);

  if (existing[0]) return existing[0].id;

  // Org not yet synced via webhook — create it now
  const [created] = await db
    .insert(organizations)
    .values({ clerkOrgId, name: orgName ?? clerkOrgId })
    .onConflictDoNothing()
    .returning({ id: organizations.id });

  if (created) return created.id;

  // Race condition: another request created it between our select and insert
  const retry = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.clerkOrgId, clerkOrgId))
    .limit(1);

  if (!retry[0]) {
    throw new Error(`Failed to resolve org for Clerk ID: ${clerkOrgId}`);
  }
  return retry[0].id;
}

/**
 * Returns the internal UUID for a Clerk org, or null if not found.
 * Use this when you don't want auto-creation (read-only contexts).
 */
export async function getDbOrgId(clerkOrgId: string): Promise<string | null> {
  const row = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.clerkOrgId, clerkOrgId))
    .limit(1);

  return row[0]?.id ?? null;
}
