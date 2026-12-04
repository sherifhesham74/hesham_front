// Supabase health + connection state for the Hesham API.
//
// WHY THIS EXISTS (read before changing it):
// The backend used to hold a direct Postgres connection (pg Pool on
// DATABASE_URL, port 5432 / pooler 6543). That path is DEAD from Vercel
// serverless on this account: TCP connects, but the TLS handshake stalls
// and every attempt times out (the same failure the old MongoDB Atlas
// path had). The direct Supabase host is no help either: on the free
// tier db.<ref>.supabase.co is IPv6-only (no A record at all) and
// Vercel's functions are IPv4-only, so it fails with
// "getaddrinfo ENOTFOUND". The one thing that ALWAYS works from Vercel
// is HTTPS on port 443, so ALL database access now goes through
// Supabase's PostgREST API (server/supabase.js) over HTTPS, with the
// service_role key from SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY.
// There is NO pg Pool, NO DATABASE_URL, and NO schema setup here: the
// tables already exist in Supabase (created by the earlier pg migration;
// the `files` table was created by hand in the SQL editor), and
// PostgREST cannot run DDL anyway. If a table is ever missing, create
// it in the Supabase dashboard SQL editor — do not add DDL here.
//
// Health = a cheap PostgREST probe (one row from `users`); 2xx means
// connected. Configuration comes ONLY from the environment variables —
// never hard-code a URL or key here, and never log the key (only the
// hostname is logged, below).
const rest = require("./supabase");

let dbStatus = "disconnected"; // disconnected | connecting | connected

// Reconnect loop (same pattern the old Mongoose/pg code used): one failed
// attempt must not leave the instance dead. Retry in the background with
// backoff until the probe succeeds, and re-queue a retry if it drops.
const RETRY_DELAYS = [5000, 10000, 20000, 30000];
let retryCount = 0;

async function connectOnce() {
  await rest.ping();
  retryCount = 0;
  dbStatus = "connected";
  console.log("DB Connected");
}

function connectWithRetry() {
  if (!rest.isConfigured()) return;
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

if (!rest.isConfigured()) {
  console.warn(
    "[db] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set - starting without a database. " +
      "/api/health will report db: disconnected and data routes will return 500s until they are set."
  );
} else {
  // Diagnostic logging only: NEVER log the service_role key. Log just
  // the PostgREST hostname.
  console.log("[db] connecting to: https://" + rest.getHost() + "/rest/v1");
  connectWithRetry();
  // REST equivalent of the old pg pool.on("error") handler: there is no
  // persistent connection to drop, so re-probe once a minute and flip
  // back to disconnected (which re-queues the retry loop) if the API
  // stops answering. unref() so the timer never keeps a serverless
  // function (or a test process) alive on its own.
  const probeTimer = setInterval(() => {
    if (dbStatus !== "connected") return;
    rest.ping().catch(() => {
      dbStatus = "disconnected";
      console.error("[db] health probe failed - marking disconnected");
      setTimeout(connectWithRetry, 5000);
    });
  }, 60000);
  if (typeof probeTimer.unref === "function") probeTimer.unref();
}

module.exports = {
  getStatus: () => dbStatus,
  isConnected: () => dbStatus === "connected",
};
