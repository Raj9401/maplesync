import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/drizzle/db";
import { clients } from "@/drizzle/schema";
import { getOrCreateDbOrgId } from "@/lib/db/org";
import { generateInboundToken } from "@/lib/inbound/token";
import { and, eq } from "drizzle-orm";

export async function GET() {
  const { userId, orgId, orgSlug } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);

  const rows = await db
    .select()
    .from(clients)
    .where(and(eq(clients.orgId, dbOrgId), eq(clients.isActive, true)));

  return NextResponse.json({ clients: rows });
}

export async function POST(request: Request) {
  const { userId, orgId, orgSlug } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { name?: string };
  const name = body.name?.trim();

  if (!name || name.length < 2) {
    return NextResponse.json(
      { error: "Client name must be at least 2 characters" },
      { status: 400 }
    );
  }

  const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);

  // Generate a URL-safe slug from the name
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const [created] = await db
    .insert(clients)
    .values({
      orgId: dbOrgId,
      name,
      slug,
      inboundToken: generateInboundToken(),
    })
    .returning();

  return NextResponse.json({ client: created }, { status: 201 });
}

export async function DELETE(request: Request) {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("clientId");
  if (!clientId) {
    return NextResponse.json({ error: "clientId is required" }, { status: 400 });
  }

  const dbOrgId = await getOrCreateDbOrgId(orgId);

  await db
    .update(clients)
    .set({ isActive: false, updatedAt: new Date() })
    .where(and(eq(clients.id, clientId), eq(clients.orgId, dbOrgId)));

  return NextResponse.json({ success: true });
}
