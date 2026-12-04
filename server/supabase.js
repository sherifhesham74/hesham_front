// Supabase PostgREST client for the Hesham API.
//
// WHY THIS EXISTS (read before changing it):
// The backend used to talk to Postgres directly (pg Pool over port 5432 /
// the Supavisor pooler on 6543, via DATABASE_URL). That path is DEAD from
// Vercel serverless on this account: TCP connects, but the TLS handshake
// stalls and every connection attempt times out (same failure the old
// MongoDB Atlas path had, on both the Frankfurt and US clusters). The
// direct Supabase connection is no help either: on the free tier
// db.<ref>.supabase.co is IPv6-only (no A record at all) and Vercel's
// functions are IPv4-only, so it fails with "getaddrinfo ENOTFOUND".
// The one thing that ALWAYS works from Vercel is HTTPS on port 443, so
// ALL database access now goes through Supabase's PostgREST API
// (<SUPABASE_URL>/rest/v1/...) over HTTPS, authenticated with the
// service_role key. The key lives ONLY in the SUPABASE_SERVICE_ROLE_KEY
// environment variable (server-side, never sent to the browser) and is
// NEVER logged — only the hostname is logged, in db.js.
//
// PostgREST query language used here (see docs):
//   select:  GET /rest/v1/<table>?select=id,doc&order=created_at.asc,id.asc
//   filter:  ?id=eq.<uuid>  (exact match on a column)
//            ?doc->>email=eq.<email>  (match on a JSONB document field)
//            ?id=in.(<uuid>,<uuid>)  (match any of a list)
//   insert:  POST /rest/v1/<table>  { "doc": {...} }  + Prefer: return=representation
//   update:  PATCH /rest/v1/<table>?id=eq.<uuid>  { "doc": {...} }
//   delete:  DELETE /rest/v1/<table>?id=eq.<uuid>
// All mutations send Prefer: return=representation so PostgREST returns
// the affected rows. On a non-2xx response PostgREST returns JSON like
// { code: "23505", message: "duplicate key value ..." } — that is thrown
// as an Error carrying .status and .code so callers can map it (e.g.
// 23505 -> "Email already in use").
//
// No npm dependency: uses the global fetch (Node 18+; Vercel runs Node 26).
const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

function isConfigured() {
  return Boolean(SUPABASE_URL && SERVICE_ROLE_KEY);
}

// Base URL without a trailing slash. The hostname is the only part of the
// URL that may ever appear in a log line (see db.js).
function baseUrl() {
  return String(SUPABASE_URL || "").replace(/\/+$/, "");
}

function getHost() {
  try {
    return new URL(SUPABASE_URL).hostname;
  } catch (_) {
    return "<invalid SUPABASE_URL format>";
  }
}

function restHeaders(extra) {
  return {
    apikey: SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
    Accept: "application/json",
    ...extra,
  };
}

// Filter helpers — values are the full PostgREST `op.value` expression.
function eq(value) {
  return `eq.${value}`;
}

function inList(values) {
  return `in.(${values.join(",")})`;
}

async function request(method, table, { query = {}, body, prefer } = {}) {
  if (!isConfigured()) {
    throw new Error(
      "Supabase is not configured (SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set)"
    );
  }
  const url = new URL(`${baseUrl()}/rest/v1/${table}`);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) url.searchParams.set(key, value);
  }
  const res = await fetch(url, {
    method,
    headers: restHeaders({
      "Content-Type": "application/json",
      ...(prefer ? { Prefer: prefer } : {}),
    }),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (_) {
    data = text;
  }
  if (!res.ok) {
    const detail =
      data && typeof data === "object" && data.message
        ? data.message
        : `PostgREST ${method} ${table} failed with status ${res.status}`;
    const err = new Error(detail);
    err.status = res.status;
    err.code = data && typeof data === "object" ? data.code : undefined;
    err.details = data;
    throw err;
  }
  return data;
}

// GET /rest/v1/<table>?select=<columns>&<filters>&order=...&limit=...
// Returns an array of rows (PostgREST always returns arrays for selects).
async function select(table, { filters = {}, columns = "id,doc", order, limit } = {}) {
  return request("GET", table, {
    query: { select: columns, ...filters, ...(order ? { order } : {}), ...(limit ? { limit: String(limit) } : {}) },
  });
}

// POST /rest/v1/<table> — body is one row object (or an array of them).
// Returns the inserted row(s).
async function insert(table, rows) {
  return request("POST", table, { body: rows, prefer: "return=representation" });
}

// PATCH /rest/v1/<table>?<filters> — body is the column patch.
// Returns the updated row(s) (empty array when nothing matched).
async function update(table, filters, patch) {
  return request("PATCH", table, { query: filters, body: patch, prefer: "return=representation" });
}

// DELETE /rest/v1/<table>?<filters>. Returns the deleted row(s).
async function del(table, filters) {
  return request("DELETE", table, { query: filters, prefer: "return=representation" });
}

// Cheap liveness probe for the health check: one row from a table that
// always exists. 2xx means the REST API answers with this key.
async function ping() {
  await select("users", { columns: "id", limit: 1 });
  return true;
}

module.exports = {
  isConfigured,
  getHost,
  eq,
  inList,
  select,
  insert,
  update,
  del,
  ping,
};
