// Node 22+ removed Buffer.SlowBuffer, which the old jsonwebtoken/jwa
// dependency (buffer-equal-constant-time) still reads at import time.
// Polyfill it before any route requires jsonwebtoken, or the function
// crashes with "Cannot read properties of undefined (reading 'prototype')".
const _buffer = require("buffer");
if (!_buffer.SlowBuffer) {
  _buffer.SlowBuffer = class SlowBuffer extends _buffer.Buffer {};
}
const express = require("express");
const mongoose = require("mongoose");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const path = require("path");
const fs = require("fs");
const cors = require("cors");
require("dotenv").config();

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
// Fail fast instead of hanging: without a DB connection Mongoose would
// otherwise buffer queries indefinitely (data routes never respond).
mongoose.set("bufferCommands", false);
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
// Back-compat: the old code served a relative "images" folder at "/".
const legacyImages = path.join(__dirname, "images");
if (fs.existsSync(legacyImages)) app.use("/", express.static(legacyImages));

// --- health / root (JSON, works even with no DB) ---
app.get("/api/health", (req, res) => {
  const states = ["disconnected", "connected", "connecting", "disconnecting"];
  res.json({
    ok: true,
    status: "ok",
    db: states[mongoose.connection.readyState] || "unknown",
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
      carsnewModel.find().populate("owner"),
      carsusedModel.find().populate("owner"),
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

// --- database: non-blocking, never crashes the server when unset/unreachable ---
const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.warn("[db] MONGO_URI is not set - starting without a database. /api/health will report db: disconnected and data routes will return 500s until it is set.");
} else {
  // Diagnostic logging only: NEVER log MONGO_URI itself - it contains the
  // database password. Log just the scheme + hostname (public Atlas endpoint)
  // and the driver's per-server failure reasons, so a bad host, DNS failure,
  // TLS problem, IP block or bad auth can be told apart.
  let dbHost = "<invalid MONGO_URI format>";
  let dbScheme = "<unknown>";
  try {
    const parsed = new URL(MONGO_URI);
    dbHost = parsed.hostname;
    dbScheme = parsed.protocol.replace(":", "");
  } catch (_) {
    // keep the placeholders above; mongoose.connect will report the failure
  }
  console.log("[db] connecting to:", dbScheme + "://" + dbHost);
  // Reconnect loop: the Vercel -> Atlas TCP path is flaky (a connect attempt
  // sometimes hangs for 10+ seconds), so one failed attempt must not leave
  // the instance dead. Retry in the background with backoff until the
  // connection succeeds, and re-queue a retry if it drops later.
  // Long timeouts: the TLS handshake to Atlas often stalls for 30+ seconds
  // (TCP itself connects in ~150 ms), so each attempt gets 60 s per socket
  // (connectTimeoutMS) and 120 s to select a server before giving up.
  const RETRY_DELAYS = [5000, 10000, 20000, 30000];
  let retryCount = 0;
  const connectWithRetry = () => {
    const state = mongoose.connection.readyState;
    if (state === 1 || state === 2) return; // already connected/connecting
    mongoose
      // family: 4 forces IPv4. Atlas hostnames can resolve to IPv6 addresses
      // and the Vercel runtime drops those connections (TLS handshake hangs
      // until timeout), so resolve/connect over IPv4 only.
      .connect(MONGO_URI, { family: 4, serverSelectionTimeoutMS: 120000, connectTimeoutMS: 60000 })
      .then(() => {
        retryCount = 0;
        console.log("DB Connected");
      })
      .catch((err) => {
        console.error("[db] connection failed:", err.name, "-", err.message);
        const servers = err && err.reason && err.reason.servers;
        if (servers) {
          const entries = servers instanceof Map ? [...servers] : Object.entries(servers);
          for (const [address, desc] of entries) {
            const e = desc && desc.error;
            console.error("[db] server", address, "->", e ? e.name + ": " + e.message : "no error detail");
          }
        }
        const delay = RETRY_DELAYS[Math.min(retryCount, RETRY_DELAYS.length - 1)];
        retryCount += 1;
        console.log("[db] retrying in", delay / 1000, "s (attempt", retryCount + ")");
        setTimeout(connectWithRetry, delay);
      });
  };
  mongoose.connection.on("disconnected", () => {
    console.log("[db] connection lost - will retry");
    setTimeout(connectWithRetry, 5000);
  });
  connectWithRetry();

  // Startup network self-test: pinpoint whether DNS, TCP or TLS is hanging
  // between this function and Atlas. Logs hostnames and timings only -
  // never the connection string or password.
  (async () => {
    try {
      const dns = require("dns").promises;
      const net = require("net");
      const https = require("https");
      try {
        const srv = await dns.resolveSrv("_mongodb._tcp." + dbHost);
        console.log("[net] SRV", dbHost, "->", JSON.stringify(srv.map((r) => r.name + ":" + r.port)));
        const first = srv[0].name;
        const addrs = await dns.lookup(first, { all: true });
        console.log("[net] DNS", first, "->", JSON.stringify(addrs));
        await new Promise((resolve) => {
          const t0 = Date.now();
          const sock = net.connect({ host: first, port: 27017, timeout: 8000 });
          sock.on("connect", () => {
            console.log("[net] TCP", first + ":27017", "OK in", Date.now() - t0, "ms");
            sock.end();
            resolve();
          });
          sock.on("timeout", () => {
            console.log("[net] TCP", first + ":27017", "TIMEOUT after", Date.now() - t0, "ms");
            sock.destroy();
            resolve();
          });
          sock.on("error", (e) => {
            console.log("[net] TCP", first + ":27017", "ERROR:", e.name, "-", e.message);
            resolve();
          });
        });
      } catch (e) {
        console.log("[net] SRV/DNS failed:", e.name, "-", e.message);
      }
      await new Promise((resolve) => {
        const t0 = Date.now();
        const req = https.get("https://cloud.mongodb.com", { timeout: 8000 }, (res) => {
          console.log("[net] HTTPS cloud.mongodb.com ->", res.statusCode, "in", Date.now() - t0, "ms");
          res.resume();
          resolve();
        });
        req.on("timeout", () => {
          console.log("[net] HTTPS TIMEOUT");
          req.destroy();
          resolve();
        });
        req.on("error", (e) => {
          console.log("[net] HTTPS ERROR:", e.name, "-", e.message);
          resolve();
        });
      });
    } catch (e) {
      console.log("[net] self-test error:", e.message);
    }
  })();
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
