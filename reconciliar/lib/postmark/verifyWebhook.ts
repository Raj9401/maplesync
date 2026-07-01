/**
 * Verifies Postmark inbound webhook requests.
 *
 * Supports optional HTTP Basic Auth (POSTMARK_WEBHOOK_USER + POSTMARK_WEBHOOK_PASSWORD)
 * configured in Postmark's inbound webhook URL settings.
 */
export function verifyPostmarkWebhook(request: Request): boolean {
  const user = process.env.POSTMARK_WEBHOOK_USER;
  const password = process.env.POSTMARK_WEBHOOK_PASSWORD;

  if (!user || !password) {
    // Allow unauthenticated webhooks in dev when credentials are not configured.
    return process.env.NODE_ENV !== "production";
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Basic ")) return false;

  try {
    const decoded = Buffer.from(authHeader.slice(6), "base64").toString("utf8");
    const colon = decoded.indexOf(":");
    if (colon === -1) return false;
    const reqUser = decoded.slice(0, colon);
    const reqPassword = decoded.slice(colon + 1);
    return reqUser === user && reqPassword === password;
  } catch {
    return false;
  }
}
