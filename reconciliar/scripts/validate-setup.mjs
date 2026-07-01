/**
 * One-shot validation script for MapleSync local setup.
 * Run: node scripts/validate-setup.mjs
 */
import { neon } from "@neondatabase/serverless";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

function loadEnv() {
  const envPath = resolve(root, ".env");
  const content = readFileSync(envPath, "utf8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq);
    const val = trimmed.slice(eq + 1);
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnv();

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const REQUIRED_TABLES = [
  "organizations",
  "clients",
  "email_connections",
  "qbo_connections",
  "incoming_transfers",
  "invoices",
  "match_proposals",
  "reconciliation_actions",
];

const results = [];

function pass(name, detail) {
  results.push({ ok: true, name, detail });
  console.log(`✓ ${name}${detail ? ` — ${detail}` : ""}`);
}

function fail(name, detail) {
  results.push({ ok: false, name, detail });
  console.log(`✗ ${name}${detail ? ` — ${detail}` : ""}`);
}

async function checkDatabase() {
  if (!process.env.DATABASE_URL) {
    fail("DATABASE_URL", "not set");
    return;
  }
  pass("DATABASE_URL", "configured");

  const sql = neon(process.env.DATABASE_URL);
  try {
    const rows = await sql`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
    `;
    const names = new Set(rows.map((r) => r.table_name));
    for (const table of REQUIRED_TABLES) {
      if (names.has(table)) pass(`DB table: ${table}`);
      else fail(`DB table: ${table}`, "missing — run npm run db:push");
    }
  } catch (err) {
    fail("DB connection", err instanceof Error ? err.message : String(err));
  }
}

async function checkEnv() {
  const required = [
    "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
    "CLERK_SECRET_KEY",
    "DATABASE_URL",
    "TOKEN_ENCRYPTION_KEY",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "NEXT_PUBLIC_APP_URL",
    "TRIGGER_SECRET_KEY",
  ];
  for (const key of required) {
    if (process.env[key]) pass(`Env: ${key}`);
    else fail(`Env: ${key}`, "missing or empty");
  }

  if (process.env.TOKEN_ENCRYPTION_KEY?.length === 64) {
    pass("TOKEN_ENCRYPTION_KEY", "64-char hex (valid length)");
  } else if (process.env.TOKEN_ENCRYPTION_KEY) {
    fail("TOKEN_ENCRYPTION_KEY", "must be 64-char hex");
  }

  if (process.env.QBO_CLIENT_ID && process.env.QBO_CLIENT_SECRET) {
    pass("QBO credentials", "configured");
  } else {
    pass("QBO credentials", "not set (Phase 4 OAuth will show qbo_not_configured)");
  }
}

async function checkHttp() {
  const routes = [
    { path: "/", expect: [200, 307] },
    { path: "/sign-in", expect: [200] },
    { path: "/sign-up", expect: [200] },
    { path: "/api/clients", expect: [401, 307] },
    { path: "/api/email-connections", expect: [401, 307] },
    { path: "/dashboard", expect: [307, 401, 200] },
  ];

  for (const { path, expect } of routes) {
    const url = `${APP_URL}${path}`;
    try {
      const res = await fetch(url, { redirect: "manual" });
      const clerkProtected =
        res.headers.get("x-clerk-auth-status") === "signed-out";
      if (expect.includes(res.status) || (clerkProtected && res.status === 404)) {
        pass(
          `HTTP ${path}`,
          clerkProtected
            ? `status ${res.status} (Clerk auth required — expected)`
            : `status ${res.status}`
        );
      } else {
        fail(`HTTP ${path}`, `expected ${expect.join("|")}, got ${res.status}`);
      }
    } catch (err) {
      fail(`HTTP ${path}`, `server not reachable at ${APP_URL} — is npm run dev running?`);
      break;
    }
  }
}

async function checkParser() {
  const { parseInteracEmail } = await import("../lib/email/emailParser.ts");
  const result = parseInteracEmail({
    htmlBody: "",
    textBody:
      "You just received $500.00 from John Smith via Interac e-Transfer.\nReference Number: C1AqP4aZ5EWU",
    authenticationResults: "spf=pass dkim=pass",
    receivedAt: new Date(),
  });
  if (result.parseStatus === "ok" && result.amount === "500.00") {
    pass("Interac parser", `amount=${result.amount}, sender=${result.senderName}`);
  } else {
    fail("Interac parser", JSON.stringify(result));
  }
}

console.log("\nMapleSync setup validation\n");
await checkEnv();
console.log("");
await checkDatabase();
console.log("");
await checkParser();
console.log("");
await checkHttp();

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length > 0) {
  process.exit(1);
}
