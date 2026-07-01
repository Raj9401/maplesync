import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { exchangeQboCode } from "@/lib/qbo/client";
import { encrypt } from "@/lib/encryption";
import { db } from "@/drizzle/db";
import { qboConnections } from "@/drizzle/schema";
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
  const realmId = searchParams.get("realmId");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.redirect(
      new URL(`/dashboard?error=qbo_auth_denied`, request.url)
    );
  }

  if (!code || !stateParam || !realmId) {
    return NextResponse.redirect(
      new URL(`/dashboard?error=qbo_auth_missing_params`, request.url)
    );
  }

  let state: OAuthState;
  try {
    state = JSON.parse(
      Buffer.from(stateParam, "base64url").toString("utf8")
    ) as OAuthState;
  } catch {
    return NextResponse.redirect(
      new URL(`/dashboard?error=qbo_auth_invalid_state`, request.url)
    );
  }

  if (state.orgId !== orgId || state.userId !== userId) {
    return NextResponse.redirect(
      new URL(`/dashboard?error=qbo_auth_state_mismatch`, request.url)
    );
  }

  try {
    const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);
    const environment =
      (process.env.QBO_ENVIRONMENT as "sandbox" | "production") ?? "sandbox";

    const tokens = await exchangeQboCode(code, realmId);

    const encryptedAccess = encrypt(tokens.accessToken);
    const encryptedRefresh = encrypt(tokens.refreshToken);

    const now = Date.now();
    const tokenExpiresAt = new Date(now + tokens.expiresIn * 1000);

    // Upsert by realmId (unique per org)
    const existing = await db
      .select()
      .from(qboConnections)
      .where(
        and(
          eq(qboConnections.orgId, dbOrgId),
          eq(qboConnections.clientId, state.clientId)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(qboConnections)
        .set({
          qboRealmId: realmId,
          encryptedAccessToken: encryptedAccess,
          encryptedRefreshToken: encryptedRefresh,
          tokenExpiresAt,
          tokenRefreshedAt: new Date(),
          isSandbox: environment === "sandbox",
          isActive: true,
          updatedAt: new Date(),
        })
        .where(eq(qboConnections.id, existing[0]!.id));
    } else {
      await db.insert(qboConnections).values({
        orgId: dbOrgId,
        clientId: state.clientId,
        qboRealmId: realmId,
        encryptedAccessToken: encryptedAccess,
        encryptedRefreshToken: encryptedRefresh,
        tokenExpiresAt,
        tokenRefreshedAt: new Date(),
        isSandbox: environment === "sandbox",
      });
    }

    return NextResponse.redirect(
      new URL(
        `/dashboard/${state.clientId}?success=qbo_connected`,
        request.url
      )
    );
  } catch (err) {
    console.error("QBO OAuth callback error:", err);
    return NextResponse.redirect(
      new URL(`/dashboard?error=qbo_auth_exchange_failed`, request.url)
    );
  }
}
