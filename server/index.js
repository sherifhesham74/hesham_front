// Node 22+ removed Buffer.SlowBuffer, which the old jsonwebtoken/jwa
// dependency (buffer-equal-constant-time) still reads at import time.
// Polyfill it before any route requires jsonwebtoken, or the function
// crashes with "Cannot read properties of undefined (reading 'prototype')".
const _buffer = require("buffer");
if (!_buffer.SlowBuffer) {
  _buffer.SlowBuffer = class SlowBuffer extends _buffer.Buffer {};
}
const express = require("express");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const path = require("path");
const fs = require("fs");
const cors = require("cors");
require("dotenv").config();

// Supabase PostgREST health + connection state (HTTPS/443, see
// server/db.js). Requiring this module starts the non-blocking health
// probe; see server/db.js.
const db = require("./db");
const rest = require("./supabase");

const app = express();
const PORT = process.env.PORT || 5000;

// --- React build location (supports BOTH repo layouts) ---
// Monorepo layout:  server/ + client/build/   -> ../client/build
// Flattened GitHub layout: server/ + build/ at repo root -> ../build
// (and ./build as a last resort). Pick the first candidate that
// actually contains an index.html, so the same server/index.js works
// in both layouts without editing paths per deployment.
const BUILD_CANDIDATES = [
  path.join(__dirname, "..", "client", "build"),
  path.join(__dirname, "..", "build"),
  path.join(__dirname, "build"),
];
const clientBuild =
  BUILD_CANDIDATES.find((p) => fs.existsSync(path.join(p, "index.html"))) || null;
if (clientBuild) {
  console.log(`[server] serving React build from ${clientBuild}`);
} else {
  console.warn(
    "[server] no React build found - checked ../client/build, ../build, ./build. " +
      "Run `npm run build` (repo root) to serve the frontend."
  );
}
const fileUpload = require("express-fileupload");

const usersRouter = require("./routes/user");
const adminRouter = require("./routes/admin");
const carsShopRouter = require("./routes/cars_shop");
const carsnewRouter = require("./routes/carsnew");
const carsnewwRouter = require("./routes/carsneww");
const carsusedRouter = require("./routes/carsused");
const carsuseddRouter = require("./routes/carsusedd");
const schoolsRouter = require("./routes/schools");
const maintainRouter = require("./routes/maintain");
const accessShopRouter = require("./routes/accessories_shop");
const accessRouter = require("./routes/accessories");

// --- middleware ---
app.use(morgan("tiny"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

// CORS: same-origin in production (frontend is served by this server).
// Only allow an explicit CLIENT_URL (or localhost:3000 in dev) when set.
const allowedOrigins = [process.env.CLIENT_URL, "http://localhost:3000"].filter(Boolean);
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : true, credentials: true }));

app.use(fileUpload());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Serve files stored in Supabase (see server/utils/imageUpload.js).
// Uploads saved under /uploads are ephemeral on Vercel, so they 404 on
// later requests; files in the database survive across requests. This
// route must be registered before the SPA fallback below, or /files/<id>
// would return the React app instead of the file bytes.
app.get("/files/:id", async (req, res) => {
  try {
    if (!rest.isConfigured()) {
      return res.status(500).json({ error: "Database is not connected" });
    }
    const rows = await rest.select("files", {
      columns: "id,data,mimetype,filename",
      filters: { id: rest.eq(req.params.id) },
      limit: 1,
    });
    if (rows.length === 0) {
      return res.status(404).json({ error: "File not found" });
    }
    const file = rows[0];
    const filename = file.filename || "file";
    const asciiName = filename
      .replace(/[^\x20-\x7E]/g, "_")
      .replace(/["\r\n]/g, "_");
    res.setHeader("Content-Type", file.mimetype || "application/octet-stream");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(filename)}`
    );
    // `data` is base64 TEXT in the files table (PostgREST cannot move
    // raw BYTEA); decode it back to the original bytes.
    res.send(Buffer.from(file.data || "", "base64"));
  } catch (err) {
    // e.g. an invalid UUID in :id: same answer as an unknown id.
    res.status(404).json({ error: "File not found" });
  }
});
// Back-compat: the old code served a relative "images" folder at "/".
const legacyImages = path.join(__dirname, "images");
if (fs.existsSync(legacyImages)) app.use("/", express.static(legacyImages));

// --- health / root (JSON, works even with no DB) ---
app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    status: "ok",
    db: db.getStatus(),
    uptime: Math.round(process.uptime()),
  });
});
app.get("/", (req, res) => {
  // Serve the SPA when the React build exists, else JSON (API-only run).
  const spa = clientBuild ? path.join(clientBuild, "index.html") : null;
  if (spa && fs.existsSync(spa)) return res.sendFile(spa);
  res.json({ message: "Hesham Sultan API - use /api/health to check status" });
});

// --- API routes (paths kept WITHOUT /api prefix for backward compat) ---
app.use("/users", usersRouter);
app.use("/admins", adminRouter);
app.use("/carsshops", carsShopRouter);
app.use("/newcars", carsnewRouter);
app.use("/newwcars", carsnewwRouter);
app.use("/usedcars", carsusedRouter);
app.use("/useddcars", carsuseddRouter);
app.use("/schools", schoolsRouter);
app.use("/maintains", maintainRouter);
app.use("/accessShops", accessShopRouter);
app.use("/accessories", accessRouter);

// Clean semantic aliases for the law-firm content. The old car-dealer
// paths above still work; these are the same routers under clear names:
//   /memos       = مذكرات النقض  (was /newcars)
//   /judgments   = أحكام النقض    (was /usedcars)
//   /archive     = الحفظ          (was /maintains)
//   /cases       = سجل القضايا    (was /schools)
//   /hearings    = جدول الجلسات   (was /accessories)
//   /clients     = سجل الموكلين   (was /useddcars)
//   /powers      = سجل التوكيلات  (was /newwcars)
const carsnewModel = require("./models/carsnew");
const carsusedModel = require("./models/carsused");

// GET /memos returns BOTH memo collections merged (newcars + usedcars),
// exactly what the /cassation-memos page shows. Other /memos methods
// (POST, GET /:id, DELETE) fall through to the carsnew router below.
app.get("/memos", async (req, res) => {
  try {
    const [a, b] = await Promise.all([
      carsnewModel.findWithOwner(),
      carsusedModel.findWithOwner(),
    ]);
    res.json([...a, ...b]);
  } catch (error) {
    res.status(500).json([]);
  }
});
app.use("/memos", carsnewRouter);
app.use("/judgments", carsusedRouter);
app.use("/archive", maintainRouter);
app.use("/cases", schoolsRouter);
app.use("/hearings", accessRouter);
app.use("/clients", carsuseddRouter);
app.use("/powers", carsnewwRouter);

// NOTE: there is no /cart or /payments route in the original backend.
// The frontend calls them, so answer with honest JSON instead of the SPA
// HTML (which axios would fail to parse). Cart is client-side only for now.
app.get("/cart", (req, res) => res.json([]));
app.delete("/cart/:id", (req, res) => res.json({ ok: true, deleted: req.params.id }));
app.post("/cart", (req, res) => res.status(501).json({ error: "Cart is not implemented on the server yet (client-side cart only)" }));
app.post("/payments", (req, res) =>
  res.status(501).json({ error: "Payments are not configured - set STRIPE_SECRET_KEY and implement the /payments endpoint (see MERGE_REPORT.md)" })
);

// Unmatched non-GET requests are API calls, not pages - answer JSON, not HTML.
app.use((req, res, next) => {
  if (req.method !== "GET") return res.status(404).json({ error: "Not found: " + req.path });
  next();
});

// --- serve the React build in production + SPA fallback (AFTER /api routes) ---
// clientBuild was resolved at startup from ../client/build, ../build, ./build.
if (clientBuild) {
  app.use(express.static(clientBuild));
  app.get("*", (req, res) => res.sendFile(path.join(clientBuild, "index.html")));
} else {
  console.warn("[server] client build not found - run `npm run build` at repo root to serve the frontend.");
}

// Export the app for serverless (Vercel) use, and only listen when run
// directly (Render / local `node server/index.js`).
module.exports = app;
if (require.main === module) {
  app.listen(PORT, (err) => {
    if (err) return console.error(err);
    console.log(`server started at port ${PORT}`);
  });
}
