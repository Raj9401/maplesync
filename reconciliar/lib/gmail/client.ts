import { google } from "googleapis";

const SCOPES = ["https://www.googleapis.com/auth/gmail.readonly"];

function getGoogleOAuthClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/auth/gmail/callback`;

  if (!clientId || !clientSecret) {
    throw new Error(
      "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set in environment variables"
    );
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

/**
 * Generates the Google OAuth consent URL for Gmail read-only access.
 * Includes state parameter for CSRF protection (encodes orgId + clientId).
 */
export function getGmailAuthUrl(state: string): string {
  const oAuth2Client = getGoogleOAuthClient();
  return oAuth2Client.generateAuthUrl({
    access_type: "offline",
    scope: SCOPES,
    prompt: "consent",
    state,
  });
}

/**
 * Exchanges an authorization code for access + refresh tokens.
 */
export async function exchangeCodeForTokens(code: string) {
  const oAuth2Client = getGoogleOAuthClient();
  const { tokens } = await oAuth2Client.getToken(code);
  return tokens;
}

/**
 * Creates an authenticated Gmail API client from decrypted tokens.
 */
export function getGmailClient(accessToken: string, refreshToken: string) {
  const oAuth2Client = getGoogleOAuthClient();
  oAuth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  return google.gmail({ version: "v1", auth: oAuth2Client });
}

/**
 * Refreshes an expired access token using the refresh token.
 * Returns the new access token and expiry date.
 */
export async function refreshAccessToken(refreshToken: string) {
  const oAuth2Client = getGoogleOAuthClient();
  oAuth2Client.setCredentials({ refresh_token: refreshToken });
  const { credentials } = await oAuth2Client.refreshAccessToken();
  return {
    accessToken: credentials.access_token,
    expiryDate: credentials.expiry_date
      ? new Date(credentials.expiry_date)
      : null,
  };
}

/**
 * Gets the email address for the authenticated user.
 */
export async function getAuthenticatedEmail(
  accessToken: string,
  refreshToken: string
): Promise<string> {
  const gmail = getGmailClient(accessToken, refreshToken);
  const profile = await gmail.users.getProfile({ userId: "me" });
  return profile.data.emailAddress ?? "";
}

/**
 * Revokes a Gmail OAuth access token at Google.
 */
export async function revokeGmailToken(accessToken: string): Promise<void> {
  const oAuth2Client = getGoogleOAuthClient();
  await oAuth2Client.revokeToken(accessToken);
}
