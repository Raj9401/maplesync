import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getQboAuthUrl } from "@/lib/qbo/client";

export async function GET(request: Request) {
  const { userId, orgId } = await auth();

  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("clientId");

  if (!clientId) {
    return NextResponse.json(
      { error: "clientId query parameter is required" },
      { status: 400 }
    );
  }

  // Check QBO credentials are configured
  if (!process.env.QBO_CLIENT_ID || !process.env.QBO_CLIENT_SECRET) {
    return NextResponse.redirect(
      new URL(
        `/dashboard/${clientId}?error=qbo_not_configured`,
        request.url
      )
    );
  }

  const state = Buffer.from(
    JSON.stringify({ orgId, clientId, userId })
  ).toString("base64url");

  const authUrl = getQboAuthUrl(state);

  return NextResponse.redirect(authUrl);
}
