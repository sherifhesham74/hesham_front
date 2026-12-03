const multer = require("multer");
const fs = require("fs");
const path = require("path");

// Uploads live under server/uploads/ and are served statically from /uploads.
// On Vercel the function filesystem is read-only except /tmp, so mkdir there
// would crash the whole function at import time - fall back to /tmp/uploads
// (uploads are ephemeral on serverless anyway; Cloudinary is the durable store).
let uploadDir = path.join(__dirname, "..", "uploads");
try {
  fs.mkdirSync(uploadDir, { recursive: true });
} catch (err) {
  uploadDir = "/tmp/uploads";
  try {
    fs.mkdirSync(uploadDir, { recursive: true });
  } catch (_) {
    // Last resort: let multer fail per-request instead of crashing import.
  }
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${Date.now()}_${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (req, file, cb) => {
    if (/^image\//.test(file.mimetype)) cb(null, true);
    else cb(new Error("Only image files are allowed"));
  },
});
module.exports = upload;
