/**
 * Test Neon DATABASE_URL from .env (no secrets printed).
 * Run: node scripts/test-db.mjs
 */
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { neon } from "@neondatabase/serverless";

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(__dirname, "../.env");

for (const line of readFileSync(envPath, "utf8").split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eq = trimmed.indexOf("=");
  if (eq === -1) continue;
  const key = trimmed.slice(0, eq);
  const val = trimmed.slice(eq + 1);
  if (!process.env[key]) process.env[key] = val;
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set in .env");
  process.exit(1);
}

// Show host only (never print password)
try {
  const host = new URL(url.replace(/^postgresql:/, "http:")).hostname;
  console.log(`Testing connection to: ${host}`);
} catch {
  console.log("Testing DATABASE_URL from .env");
}

try {
  const sql = neon(url);
  const [row] = await sql`SELECT current_database() AS db, current_user AS usr`;
  console.log("Connection OK:", row);
  process.exit(0);
} catch (err) {
  const msg = err instanceof Error ? err.message : String(err);
  console.error("Connection FAILED:", msg);
  if (msg.includes("password authentication failed")) {
    console.error(`
Fix: open https://console.neon.tech → your project → Connect
  1. Copy the POOLED connection string
  2. Replace DATABASE_URL in reconciliar/.env
  3. Restart the dev server (npm run dev)
  4. Re-run: npm run db:push`);
  }
  process.exit(1);
}
