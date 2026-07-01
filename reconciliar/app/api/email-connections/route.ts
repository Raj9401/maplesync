import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/drizzle/db";
import { emailConnections } from "@/drizzle/schema";
import { getOrCreateDbOrgId } from "@/lib/db/org";
import { and, eq } from "drizzle-orm";
import { revokeGmailToken } from "@/lib/gmail/client";

/**
 * GET /api/email-connections?clientId=xxx
 * List email connections for a given workspace.
 */
export async function GET(request: Request) {
  const { userId, orgId, orgSlug } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("clientId");

  if (!clientId) {
    return NextResponse.json(
      { error: "clientId is required" },
      { status: 400 }
    );
  }

  const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);

  const connections = await db
    .select({
      id: emailConnections.id,
      provider: emailConnections.provider,
      emailAddress: emailConnections.emailAddress,
      isActive: emailConnections.isActive,
      lastSyncedAt: emailConnections.lastSyncedAt,
      createdAt: emailConnections.createdAt,
    })
    .from(emailConnections)
    .where(
      and(
        eq(emailConnections.orgId, dbOrgId),
        eq(emailConnections.clientId, clientId)
      )
    );

  return NextResponse.json({ connections });
}

/**
 * DELETE /api/email-connections
 * Disconnect Gmail: revoke OAuth token and deactivate connection.
 * Body: { connectionId: string }
 */
export async function DELETE(request: Request) {
  const { userId, orgId, orgSlug } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { connectionId } = body as { connectionId: string };

  if (!connectionId) {
    return NextResponse.json(
      { error: "connectionId is required" },
      { status: 400 }
    );
  }

  const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);

  const [connection] = await db
    .select()
    .from(emailConnections)
    .where(
      and(
        eq(emailConnections.id, connectionId),
        eq(emailConnections.orgId, dbOrgId)
      )
    )
    .limit(1);

  if (!connection) {
    return NextResponse.json(
      { error: "Connection not found" },
      { status: 404 }
    );
  }

  if (connection.encryptedAccessToken) {
    try {
      const { decrypt } = await import("@/lib/encryption");
      const accessToken = decrypt(connection.encryptedAccessToken);
      await revokeGmailToken(accessToken);
    } catch (err) {
      console.warn("Gmail token revoke failed (continuing disconnect):", err);
    }
  }

  await db
    .update(emailConnections)
    .set({
      isActive: false,
      encryptedAccessToken: null,
      encryptedRefreshToken: null,
      updatedAt: new Date(),
    })
    .where(eq(emailConnections.id, connectionId));

  return NextResponse.json({ success: true });
}
