import { auth } from "@clerk/nextjs/server";

export interface AuthContext {
  userId: string;
  orgId: string;
}

/**
 * Extracts and validates the authenticated user's org context from Clerk JWT.
 * Every API route and server component touching client data must call this.
 * Throws 401 if not authenticated, 403 if no org is selected.
 */
export async function getAuthContext(): Promise<AuthContext> {
  const { userId, orgId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized: No authenticated user");
  }

  if (!orgId) {
    throw new Error("Forbidden: No organization selected");
  }

  return { userId, orgId };
}

/**
 * Guards against cross-tenant access. Call this when a route receives
 * an orgId or clientId from request params/body to ensure it matches
 * the JWT claim. Never trust client-supplied orgId over the JWT.
 */
export function enforceOrgScope(
  jwtOrgId: string,
  requestedOrgId: string
): void {
  if (jwtOrgId !== requestedOrgId) {
    throw new Error(
      "Forbidden: Organization ID mismatch — cross-tenant access denied"
    );
  }
}
