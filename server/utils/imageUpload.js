const cloudinary = require("../config/cloudinary");
const fs = require("fs");
const path = require("path");

// Where files are kept when Cloudinary is not configured.
// On Vercel the function filesystem is read-only except /tmp, so mkdir
// there would crash the whole function at import time - fall back to
// /tmp/uploads (uploads are ephemeral on serverless anyway).
let uploadDir = path.join(__dirname, "..", "uploads");
try {
  fs.mkdirSync(uploadDir, { recursive: true });
} catch (err) {
  uploadDir = "/tmp/uploads";
  try {
    fs.mkdirSync(uploadDir, { recursive: true });
  } catch (_) {}
}

function saveLocally(buffer, mimetype) {
  const ext = (mimetype && mimetype.split("/")[1]) || "bin";
  const safeExt = ext.replace(/[^a-zA-Z0-9]/g, "") || "bin";
  const name = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
  fs.writeFileSync(path.join(uploadDir, name), buffer);
  // Served statically from /uploads by server/index.js.
  return `/uploads/${name}`;
}

// Resolve an image for a listing POST from any of the shapes the app sends:
//  - multipart file via express-fileupload: req.files.image (buffer in .data)
//  - JSON/FormData field: req.body.image as a Cloudinary/base64/data URL or a plain URL
// Returns a hosted URL string, a local /uploads/... path, or null when there
// is no usable image. Never throws for a missing image - the listing is
// still created.
// When Cloudinary is NOT configured, files are saved locally under
// server/uploads/ instead of being silently dropped (the old behaviour:
// resolveImage returned null and the route saved the memo with no file).
async function resolveImage(req) {
  let image = req.body && req.body.image;

  if (req.files && req.files.image) {
    const f = Array.isArray(req.files.image) ? req.files.image[0] : req.files.image;
    if (f && f.data) {
      if (cloudinary.isConfigured) {
        image = `data:${f.mimetype || "application/octet-stream"};base64,${f.data.toString("base64")}`;
      } else {
        return saveLocally(f.data, f.mimetype);
      }
    } else if (f && f.tempFilePath) {
      image = f.tempFilePath;
    }
  }

  if (!image || typeof image !== "string" || image.startsWith("[object")) return null;
  if (/^https?:\/\//.test(image)) return image; // already hosted (e.g. Cloudinary URL)
  if (/^\/uploads\//.test(image)) return image; // already a local path

  // data: URL (the dashboard form converts the picked file to base64).
  const dataUrl = image.match(/^data:([^;,]+)?;base64,(.+)$/);
  if (dataUrl) {
    if (!cloudinary.isConfigured) {
      return saveLocally(Buffer.from(dataUrl[2], "base64"), dataUrl[1]);
    }
    // else fall through and upload the data URL to Cloudinary below
  }

  if (!cloudinary.isConfigured) return null; // nothing to host it with

  const opts = { resource_type: "auto", type: "upload" };
  if (process.env.CLOUDINARY_UPLOAD_PRESET) opts.upload_preset = process.env.CLOUDINARY_UPLOAD_PRESET;
  const result = await cloudinary.uploader.upload(image, opts);
  return result.secure_url || result.url || null;
}

module.exports = { resolveImage };
