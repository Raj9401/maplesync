import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/drizzle/db";
import { getOrCreateDbOrgId } from "@/lib/db/org";
import { getPaymentDistribution } from "@/lib/analytics/queries";
import { parseAnalyticsFilters } from "@/lib/analytics/parseFilters";

export async function GET(request: Request) {
  const { orgId, orgSlug } = await auth();
  if (!orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);
  const filters = parseAnalyticsFilters(Object.fromEntries(searchParams));

  const data = await getPaymentDistribution(db, dbOrgId, filters);

  return NextResponse.json(data, {
    headers: { "Cache-Control": "private, max-age=60" },
  });
}
