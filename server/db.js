// PostgreSQL connection for the Hesham API.
//
// Replaces the old Mongoose / MongoDB Atlas connection. Configuration comes
// ONLY from the DATABASE_URL environment variable - never hard-code a
// connection string or password here.
// Supabase (and other hosted Postgres) needs SSL; a local Postgres does not.
//
// IMPORTANT: DATABASE_URL must be the Supabase TRANSACTION POOLER URI
// (aws-1-us-west-2.pooler.supabase.com:6543, user postgres.<ref>). The
// direct connection (db.<ref>.supabase.co:5432) is IPv6-only on the free
// tier and Vercel's functions are IPv4-only, so it fails with
// "getaddrinfo ENOTFOUND" - do not switch to it (tried 2026-12-05).
const { Pool } = require("pg");

const DATABASE_URL = process.env.DATABASE_URL;

let dbStatus = "disconnected"; // disconnected | connecting | connected
let pool = null;

function isLocalDatabase(url) {
  try {
    const host = new URL(url).hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch (_) {
    return false;
  }
}

function createPool() {
  return new Pool({
    connectionString: DATABASE_URL,
    // Supabase free tier allows few concurrent connections; keep the pool
    // small so serverless instances do not exhaust it.
    max: 5,
    // The TLS handshake to the Supabase pooler sometimes stalls for 10+ s
    // from Vercel (same pattern the old MongoDB Atlas path had), so give
    // each connection attempt 30 s instead of the 10 s default.
    connectionTimeoutMillis: 30000,
    ssl: isLocalDatabase(DATABASE_URL)
      ? false
      : { rejectUnauthorized: false },
  });
}

// One table per old Mongo collection. Each row is a JSONB document plus a
// UUID primary key exposed to the API as `_id` (the old Mongo _id shape).
// The legacy numeric `id` field, when the client sends one, stays inside
// the document exactly as before.
const TABLES = [
  "carsnew",
  "carsneww",
  "carsused",
  "carsusedd",
  "accessories",
  "accessories_shops",
  "carsshops",
  "maintain",
  "schools",
  "users",
  "admins",
];

async function ensureSchema(client) {
  for (const table of TABLES) {
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${table} (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        doc JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`
    );
  }
  // Uploaded file bytes. Vercel's serverless filesystem is ephemeral
  // (/tmp disappears between requests), so files must live in the
  // database or downloads 404. Stored raw (BYTEA) with the original
  // filename and mimetype; served by GET /files/:id.
  await client.query(
    `CREATE TABLE IF NOT EXISTS files (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      data BYTEA NOT NULL,
      mimetype TEXT,
      filename TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`
  );
  // Email must be unique for the accounts that log in (mirrors the
  // `unique: true` on the old Mongoose user/admin schemas).
  await client.query(
    "CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users ((doc->>'email'))"
  );
  await client.query(
    "CREATE UNIQUE INDEX IF NOT EXISTS admins_email_idx ON admins ((doc->>'email'))"
  );
}

// Reconnect loop (same pattern the old Mongoose code used): one failed
// attempt must not leave the instance dead. Retry in the background with
// backoff until the connection succeeds, and re-queue a retry if it drops.
const RETRY_DELAYS = [5000, 10000, 20000, 30000];
let retryCount = 0;

async function connectOnce() {
  const client = await pool.connect();
  try {
    await client.query("SELECT 1");
    await ensureSchema(client);
  } finally {
    client.release();
  }
  retryCount = 0;
  dbStatus = "connected";
  console.log("DB Connected");
}

function connectWithRetry() {
  if (!pool) return;
  if (dbStatus === "connected" || dbStatus === "connecting") return;
  dbStatus = "connecting";
  connectOnce().catch((err) => {
    dbStatus = "disconnected";
    console.error("[db] connection failed:", err.name || "Error", "-", err.message);
    const delay = RETRY_DELAYS[Math.min(retryCount, RETRY_DELAYS.length - 1)];
    retryCount += 1;
    console.log("[db] retrying in", delay / 1000, "s (attempt", retryCount + ")");
    setTimeout(connectWithRetry, delay);
  });
}

if (!DATABASE_URL) {
  console.warn(
    "[db] DATABASE_URL is not set - starting without a database. " +
      "/api/health will report db: disconnected and data routes will return 500s until it is set."
  );
} else {
  // Diagnostic logging only: NEVER log DATABASE_URL itself - it contains
  // the database password. Log just the scheme + hostname.
  let dbHost = "<invalid DATABASE_URL format>";
  try {
    dbHost = new URL(DATABASE_URL).hostname;
  } catch (_) {
    // keep the placeholder above; the pool will report the failure
  }
  console.log("[db] connecting to: postgres://" + dbHost);
  pool = createPool();
  pool.on("error", (err) => {
    console.error("[db] pool error:", err.message);
    if (dbStatus === "connected") {
      dbStatus = "disconnected";
      setTimeout(connectWithRetry, 5000);
    }
  });
  connectWithRetry();
}

module.exports = {
  pool,
  getStatus: () => dbStatus,
  isConnected: () => dbStatus === "connected",
};
