import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/drizzle/db";
import { matchProposals } from "@/drizzle/schema";
import { getOrCreateDbOrgId } from "@/lib/db/org";
import { and, eq } from "drizzle-orm";

export async function PATCH(
  request: Request,
  { params }: { params: { proposalId: string } }
) {
  const { userId, orgId, orgSlug } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    action?: "accept" | "reject";
  };

  if (body.action !== "accept" && body.action !== "reject") {
    return NextResponse.json(
      { error: "action must be 'accept' or 'reject'" },
      { status: 400 }
    );
  }

  const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);

  const [proposal] = await db
    .select()
    .from(matchProposals)
    .where(
      and(
        eq(matchProposals.id, params.proposalId),
        eq(matchProposals.orgId, dbOrgId),
        eq(matchProposals.status, "pending")
      )
    )
    .limit(1);

  if (!proposal) {
    return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
  }

  const newStatus = body.action === "accept" ? "accepted" : "rejected";

  await db
    .update(matchProposals)
    .set({ status: newStatus, updatedAt: new Date() })
    .where(eq(matchProposals.id, params.proposalId));

  // Phase 7 will apply accepted proposals to QBO via applyQBOPayment()

  return NextResponse.json({ success: true, status: newStatus });
}
