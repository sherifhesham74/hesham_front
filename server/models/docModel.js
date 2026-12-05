// Shared data-access helper: one Supabase table per old Mongo collection.
//
// Each row is { id UUID, doc JSONB, created_at } and the API-facing shape
// is { _id: <uuid>, ...doc, __v: 0 } - the same JSON Mongoose returned
// (_id as a string, __v: 0, document fields as stored).
//
// The methods mirror the Mongoose calls the routes used, so the routes stay
// structurally identical: find, findOne, findById, create, updateOne,
// deleteOne, plus findWithOwner / findByIdWithOwner for .populate("owner")
// and signup / login for the account models.
//
// Storage access is PostgREST over HTTPS (server/supabase.js), NOT a
// direct Postgres connection: Vercel's serverless functions cannot reach
// database ports from this account (TCP/TLS stalls on 5432/6543, and the
// direct Supabase host is IPv6-only on the free tier). See supabase.js.
const rest = require("../supabase");
const bcrypt = require("bcryptjs");
const validator = require("validator");

function requireRest() {
  if (!rest.isConfigured()) {
    throw new Error(
      "Database is not connected (SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set)"
    );
  }
  return rest;
}

// Serialize one row exactly like a Mongoose document serializes to JSON.
function toDoc(row) {
  if (!row) return null;
  return { _id: row.id, ...row.doc, __v: 0 };
}

function stripMeta(data) {
  const out = { ...(data || {}) };
  delete out._id;
  delete out.__v;
  return out;
}

// --- field casting: mirrors what the Mongoose schemas did on save ---
// price is a Date in every car-like schema, so it came back as an ISO
// string; motor/year/id/phone are Numbers; image is an Array.
function castValue(field, value) {
  if (value === undefined || value === null) return value;
  if (field === "price") {
    const d = new Date(value);
    if (isNaN(d.getTime())) {
      throw new Error(`Cast to date failed for value "${value}" at path "price"`);
    }
    return d.toISOString();
  }
  if (field === "motor" || field === "year" || field === "id" || field === "phone") {
    if (value === "") return value;
    const n = Number(value);
    if (isNaN(n)) {
      throw new Error(`Cast to number failed for value "${value}" at path "${field}"`);
    }
    return n;
  }
  if (field === "image") {
    return Array.isArray(value) ? value : [value];
  }
  return value;
}

function castDoc(data) {
  const out = { ...data };
  for (const key of Object.keys(out)) out[key] = castValue(key, out[key]);
  return out;
}

// The old code dropped owner values that were not valid Mongo ObjectIds.
// Postgres ids are UUIDs, so the equivalent check is: a non-empty string
// that is not one of the placeholder literals the frontend used to send.
// (The old check would also have rejected a UUID owner; this one keeps it.)
function isValidOwner(value) {
  return (
    typeof value === "string" &&
    value !== "" &&
    value !== "undefined" &&
    value !== "null"
  );
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Field whitelists mirror Mongoose strict mode: fields not in the schema
// were dropped on save. Each model passes its schema's field list.
const CAR_FIELDS = [
  "image", "id", "name", "model", "price",
  "transmission", "motor", "color", "year", "shopName",
];
const CAR_FIELDS_WITH_OWNER = [...CAR_FIELDS, "owner"];
const USER_FIELDS = ["image", "fname", "lname", "phone", "email", "password", "adress", "passkeys", "resetAttempts", "resetLockedUntil"];
const ADMIN_FIELDS = ["email", "password"];
const SHOP_FIELDS = [...CAR_FIELDS, "email", "password"];

function createDocModel(table, options = {}) {
  const { auth = false, cast = true, fields = null } = options;

  // Drop _id/__v and any field outside the schema, then cast the rest.
  function sanitize(data) {
    let out = stripMeta(data);
    if (fields) {
      const keep = {};
      for (const key of fields) if (key in out) keep[key] = out[key];
      out = keep;
    }
    return cast ? castDoc(out) : out;
  }

  async function find() {
    const rows = await requireRest().select(table, {
      order: "created_at.asc,id.asc",
      // PostgREST caps rows per request (Supabase default 1000); ask for
      // the max explicitly so a list is not silently truncated below it.
      limit: 1000,
    });
    return rows.map(toDoc);
  }

  // Exact match on document fields, e.g. findOne({ email }).
  // PostgREST JSONB lookup: doc->>email=eq.<value>.
  async function findOne(filter) {
    const filters = {};
    for (const [key, value] of Object.entries(filter || {})) {
      filters[`doc->>${key}`] = rest.eq(String(value));
    }
    const rows = await requireRest().select(table, { filters, limit: 1 });
    return toDoc(rows[0]);
  }

  // Accepts a bare id string or { _id } like the old Mongoose calls did.
  async function findById(id) {
    const raw = id && typeof id === "object" ? id._id : id;
    const rows = await requireRest().select(table, {
      filters: { id: rest.eq(raw) },
      limit: 1,
    });
    return toDoc(rows[0]);
  }

  async function create(data) {
    const doc = sanitize(data);
    try {
      const rows = await requireRest().insert(table, { doc });
      return toDoc(rows[0]);
    } catch (err) {
      // Unique-email backstop (users/admins): PostgREST answers 409 with
      // code 23505 on a unique-index violation — same message the signup
      // duplicate check throws, so a race still reports "Email already in use".
      if (err && err.code === "23505") throw new Error("Email already in use");
      throw err;
    }
  }

  // Mirrors Mongoose updateOne({_id}, plainObject): fields are set (not
  // replaced), _id cannot be changed, and the result carries the same shape.
  async function updateOne(filter, update) {
    const raw = filter && typeof filter === "object" ? filter._id : filter;
    const db = requireRest();
    const existing = await db.select(table, {
      filters: { id: rest.eq(raw) },
      limit: 1,
    });
    if (existing.length === 0) {
      return {
        acknowledged: true,
        matchedCount: 0,
        modifiedCount: 0,
        upsertedCount: 0,
        upsertedId: null,
      };
    }
    const oldDoc = existing[0].doc;
    const patch = sanitize(update);
    const merged = { ...oldDoc, ...patch };
    const changed = JSON.stringify(merged) !== JSON.stringify(oldDoc);
    if (changed) {
      await db.update(table, { id: rest.eq(existing[0].id) }, { doc: merged });
    }
    return {
      acknowledged: true,
      matchedCount: 1,
      modifiedCount: changed ? 1 : 0,
      upsertedCount: 0,
      upsertedId: null,
    };
  }

  async function deleteOne(filter) {
    const raw = filter && typeof filter === "object" ? filter._id : filter;
    const rows = await requireRest().del(table, { id: rest.eq(raw) });
    return { acknowledged: true, deletedCount: rows.length };
  }

  // Replace a stored owner id with the referenced CarsShop document,
  // exactly like Mongoose .populate("owner"). When the shop is missing the
  // stored id is left as-is (Mongoose leaves the ObjectId in place).
  async function withOwner(docs) {
    const list = Array.isArray(docs) ? docs : [docs];
    const ids = [
      ...new Set(
        list
          .map((d) => d && d.owner)
          .filter((v) => typeof v === "string" && UUID_RE.test(v))
      ),
    ];
    let shops = {};
    if (ids.length > 0) {
      const rows = await requireRest().select("carsshops", {
        filters: { id: rest.inList(ids) },
        limit: 1000,
      });
      shops = Object.fromEntries(rows.map((r) => [r.id, toDoc(r)]));
    }
    return list.map((d) => {
      if (!d || !d.owner) return d;
      return shops[d.owner] ? { ...d, owner: shops[d.owner] } : d;
    });
  }

  async function findWithOwner() {
    return withOwner(await find());
  }

  async function findByIdWithOwner(id) {
    const doc = await findById(id);
    if (!doc) return null;
    return (await withOwner([doc]))[0];
  }

  // --- account methods (user/admin; also cars_shop/accessories_shop,
  // whose login/signup routes are disabled today, like the old code) ---
  // Error messages are byte-identical to the old Mongoose statics: the
  // frontend shows them to the user.
  async function signup(email, password) {
    if (!email || !password) throw new Error("All fields must be filled");
    if (!validator.isEmail(email)) throw new Error("Email not valid");
    if (!validator.isStrongPassword(password)) {
      throw new Error("Password not strong enough");
    }
    const exists = await findOne({ email });
    if (exists) throw new Error("Email already in use");
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);
    return create({ email, password: hash });
  }

  async function login(email, password) {
    if (!email || !password) throw new Error("All fields must be filled");
    const account = await findOne({ email });
    if (!account) throw new Error("Incorrect email");
    const match = await bcrypt.compare(password, account.password);
    if (!match) throw new Error("Incorrect password");
    return account;
  }

  const model = {
    find,
    findOne,
    findById,
    create,
    updateOne,
    deleteOne,
    findWithOwner,
    findByIdWithOwner,
  };
  if (auth) {
    model.signup = signup;
    model.login = login;
  }
  return model;
}

module.exports = {
  createDocModel,
  isValidOwner,
  toDoc,
  CAR_FIELDS,
  CAR_FIELDS_WITH_OWNER,
  USER_FIELDS,
  ADMIN_FIELDS,
  SHOP_FIELDS,
};
