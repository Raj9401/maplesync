import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getGmailAuthUrl } from "@/lib/gmail";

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

  // Encode org context in state for CSRF protection + post-callback routing
  const state = Buffer.from(
    JSON.stringify({ orgId, clientId, userId })
  ).toString("base64url");

  const authUrl = getGmailAuthUrl(state);

  return NextResponse.redirect(authUrl);
}
