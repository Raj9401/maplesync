import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { exchangeCodeForTokens, getAuthenticatedEmail } from "@/lib/gmail";
import { encrypt } from "@/lib/encryption";
import { db } from "@/drizzle/db";
import { emailConnections } from "@/drizzle/schema";
import { getOrCreateDbOrgId } from "@/lib/db/org";
import { and, eq } from "drizzle-orm";

interface OAuthState {
  orgId: string;
  clientId: string;
  userId: string;
}

export async function GET(request: Request) {
  const { userId, orgId, orgSlug } = await auth();

  if (!userId || !orgId) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const stateParam = searchParams.get("state");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.redirect(
      new URL(`/dashboard?error=gmail_auth_denied`, request.url)
    );
  }

  if (!code || !stateParam) {
    return NextResponse.redirect(
      new URL(`/dashboard?error=gmail_auth_missing_params`, request.url)
    );
  }

  let state: OAuthState;
  try {
    state = JSON.parse(
      Buffer.from(stateParam, "base64url").toString("utf8")
    ) as OAuthState;
  } catch {
    return NextResponse.redirect(
      new URL(`/dashboard?error=gmail_auth_invalid_state`, request.url)
    );
  }

  if (state.orgId !== orgId || state.userId !== userId) {
    return NextResponse.redirect(
      new URL(`/dashboard?error=gmail_auth_state_mismatch`, request.url)
    );
  }

  try {
    // Resolve Clerk orgId → internal DB UUID
    const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);

    const tokens = await exchangeCodeForTokens(code);

    if (!tokens.access_token || !tokens.refresh_token) {
      return NextResponse.redirect(
        new URL(`/dashboard?error=gmail_auth_no_tokens`, request.url)
      );
    }

    const emailAddress = await getAuthenticatedEmail(
      tokens.access_token,
      tokens.refresh_token
    );

    const encryptedAccess = encrypt(tokens.access_token);
    const encryptedRefresh = encrypt(tokens.refresh_token);
    const tokenExpiry = tokens.expiry_date
      ? new Date(tokens.expiry_date)
      : null;

    const existing = await db
      .select()
      .from(emailConnections)
      .where(
        and(
          eq(emailConnections.orgId, dbOrgId),
          eq(emailConnections.clientId, state.clientId),
          eq(emailConnections.provider, "gmail")
        )
      )
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(emailConnections)
        .set({
          emailAddress,
          encryptedAccessToken: encryptedAccess,
          encryptedRefreshToken: encryptedRefresh,
          tokenExpiresAt: tokenExpiry,
          isActive: true,
          updatedAt: new Date(),
        })
        .where(eq(emailConnections.id, existing[0]!.id));
    } else {
      await db.insert(emailConnections).values({
        orgId: dbOrgId,
        clientId: state.clientId,
        provider: "gmail",
        emailAddress,
        encryptedAccessToken: encryptedAccess,
        encryptedRefreshToken: encryptedRefresh,
        tokenExpiresAt: tokenExpiry,
      });
    }

    return NextResponse.redirect(
      new URL(
        `/dashboard/analytics?success=gmail_connected&syncing=1`,
        request.url
      )
    );
  } catch (err) {
    console.error("Gmail OAuth callback error:", err);
    return NextResponse.redirect(
      new URL(`/dashboard?error=gmail_auth_exchange_failed`, request.url)
    );
  }
}
