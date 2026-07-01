/**
 * MapleSync — QuickBooks Online OAuth + API Client
 *
 * Uses standard OAuth 2.0 (authorization code grant) as required by Intuit.
 * All token storage is handled by the caller; this module only handles
 * HTTP communication with Intuit's servers.
 *
 * Scopes: com.intuit.quickbooks.accounting
 * Docs: https://developer.intuit.com/app/developer/qbo/docs/develop/authentication-and-authorization/oauth-2.0
 */

const QBO_OAUTH_BASE = "https://appcenter.intuit.com/connect/oauth2";
const QBO_TOKEN_URL =
  "https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer";
const QBO_REVOKE_URL =
  "https://developer.api.intuit.com/v2/oauth2/tokens/revoke";
const QBO_SCOPES = ["com.intuit.quickbooks.accounting"];

export type QboEnvironment = "sandbox" | "production";

function getQboCredentials() {
  const clientId = process.env.QBO_CLIENT_ID;
  const clientSecret = process.env.QBO_CLIENT_SECRET;
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const redirectUri = `${appUrl}/api/auth/qbo/callback`;
  const environment: QboEnvironment =
    (process.env.QBO_ENVIRONMENT as QboEnvironment) ?? "sandbox";

  if (!clientId || !clientSecret) {
    throw new Error(
      "QBO_CLIENT_ID and QBO_CLIENT_SECRET must be set in environment variables"
    );
  }

  return { clientId, clientSecret, redirectUri, environment };
}

export function getQboApiBase(environment: QboEnvironment): string {
  return environment === "sandbox"
    ? "https://sandbox-quickbooks.api.intuit.com"
    : "https://quickbooks.api.intuit.com";
}

/**
 * Generates the Intuit OAuth authorization URL.
 * The state parameter is a base64url-encoded JSON blob: { orgId, clientId, userId }.
 */
export function getQboAuthUrl(state: string): string {
  const { clientId, redirectUri } = getQboCredentials();

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    scope: QBO_SCOPES.join(" "),
    redirect_uri: redirectUri,
    state,
  });

  return `${QBO_OAUTH_BASE}?${params.toString()}`;
}

export interface QboTokens {
  accessToken: string;
  refreshToken: string;
  /** Seconds from now until the access token expires (typically 3600) */
  expiresIn: number;
  /** Seconds from now until the refresh token expires (typically 8726400 = ~101 days) */
  refreshTokenExpiresIn: number;
  realmId: string;
}

/**
 * Exchanges an authorization code (from the OAuth callback) for tokens.
 * realmId must be passed from the callback's `realmId` query parameter.
 */
export async function exchangeQboCode(
  code: string,
  realmId: string
): Promise<QboTokens> {
  const { clientId, clientSecret, redirectUri } = getQboCredentials();

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString(
    "base64"
  );

  const res = await fetch(QBO_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${basicAuth}`,
      Accept: "application/json",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`QBO token exchange failed (${res.status}): ${text}`);
  }

  const data = (await res.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    x_refresh_token_expires_in: number;
  };

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresIn: data.expires_in,
    refreshTokenExpiresIn: data.x_refresh_token_expires_in,
    realmId,
  };
}

/**
 * Refreshes an expired QBO access token.
 */
export async function refreshQboToken(
  refreshToken: string
): Promise<{ accessToken: string; expiresIn: number; refreshTokenExpiresIn: number }> {
  const { clientId, clientSecret } = getQboCredentials();

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString(
    "base64"
  );

  const res = await fetch(QBO_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${basicAuth}`,
      Accept: "application/json",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`QBO token refresh failed (${res.status}): ${text}`);
  }

  const data = (await res.json()) as {
    access_token: string;
    expires_in: number;
    x_refresh_token_expires_in: number;
  };

  return {
    accessToken: data.access_token,
    expiresIn: data.expires_in,
    refreshTokenExpiresIn: data.x_refresh_token_expires_in,
  };
}

/**
 * Revokes a QBO token (access or refresh).
 * Call this when a user disconnects QBO.
 */
export async function revokeQboToken(token: string): Promise<void> {
  const { clientId, clientSecret } = getQboCredentials();

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString(
    "base64"
  );

  await fetch(QBO_REVOKE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${basicAuth}`,
      Accept: "application/json",
    },
    body: JSON.stringify({ token }),
  });
}

// ─── QBO API calls ──────────────────────────────────────────────────────────

export interface QboInvoice {
  Id: string;
  CustomerRef: { name: string; value: string };
  Balance: number;
  DueDate?: string;
  DocNumber?: string;
  PrivateNote?: string;
  CustomerMemo?: { value: string };
  TxnDate?: string;
}

interface QboQueryResponse {
  QueryResponse: {
    Invoice?: QboInvoice[];
    maxResults?: number;
    startPosition?: number;
    totalCount?: number;
  };
}

/**
 * Fetches all open (Balance > 0) invoices from QBO for a given company.
 * Paginates up to 1,000 invoices (configurable).
 */
export async function fetchQboOpenInvoices(
  accessToken: string,
  realmId: string,
  environment: QboEnvironment
): Promise<QboInvoice[]> {
  const base = getQboApiBase(environment);
  const allInvoices: QboInvoice[] = [];
  const pageSize = 100;
  let startPosition = 1;
  let hasMore = true;

  while (hasMore) {
    const query = encodeURIComponent(
      `SELECT * FROM Invoice WHERE Balance > 0 MAXRESULTS ${pageSize} STARTPOSITION ${startPosition}`
    );

    const res = await fetch(
      `${base}/v3/company/${realmId}/query?query=${query}&minorversion=65`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: "application/json",
        },
      }
    );

    if (!res.ok) {
      const text = await res.text();
      throw new Error(
        `QBO invoice fetch failed (${res.status}): ${text}`
      );
    }

    const data = (await res.json()) as QboQueryResponse;
    const page = data.QueryResponse.Invoice ?? [];
    allInvoices.push(...page);

    if (page.length < pageSize) {
      hasMore = false;
    } else {
      startPosition += pageSize;
      // Guard: never fetch more than 1,000 invoices per sync
      if (startPosition > 1000) hasMore = false;
    }
  }

  return allInvoices;
}
