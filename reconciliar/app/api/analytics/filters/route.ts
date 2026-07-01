import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/drizzle/db";
import { getOrCreateDbOrgId } from "@/lib/db/org";
import { getFilterOptions } from "@/lib/analytics/queries";

export async function GET() {
  const { orgId, orgSlug } = await auth();
  if (!orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);
  const options = await getFilterOptions(db, dbOrgId);

  return NextResponse.json(options, {
    headers: { "Cache-Control": "private, max-age=120" },
  });
}
