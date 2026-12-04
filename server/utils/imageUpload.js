const cloudinary = require("../config/cloudinary");
const rest = require("../supabase");

// Uploaded file bytes are stored in Supabase (the `files` table, as
// base64 TEXT) and served back by GET /files/:id. On Vercel the function
// filesystem is read-only except /tmp, which disappears between requests,
// so files saved under server/uploads/ (or /tmp/uploads) 404 on later
// downloads. The database is the durable store. When Cloudinary is
// configured, uploads go there first, exactly as before.
// (The files table used to hold BYTEA via a direct Postgres connection;
// PostgREST over HTTPS cannot move raw bytes, so the column is now TEXT
// holding base64. GET /files/:id decodes it back to bytes.)
// express-fileupload (busboy) decodes multipart filenames as Latin-1, so
// a UTF-8 filename (e.g. Arabic) arrives mojibake'd. Recover the original
// when the Latin-1 bytes form valid UTF-8; otherwise keep the name as-is
// (a genuinely Latin-1 name decodes with U+FFFD replacement characters).
function fixMultipartFilename(name) {
  if (!name) return name;
  const fixed = Buffer.from(name, "latin1").toString("utf8");
  if (fixed.includes("\uFFFD")) return name;
  return fixed;
}

async function storeFile(buffer, mimetype, filename) {
  if (!rest.isConfigured()) {
    throw new Error(
      "Database is not connected (SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set)"
    );
  }
  const rows = await rest.insert("files", {
    data: buffer.toString("base64"),
    mimetype: mimetype || "application/octet-stream",
    filename: filename || "file",
  });
  return `/files/${rows[0].id}`;
}

// Resolve an image for a listing POST from any of the shapes the app sends:
//  - multipart file via express-fileupload: req.files.image (buffer in .data)
//  - JSON/FormData field: req.body.image as a Cloudinary/base64/data URL or a plain URL
// Returns a hosted URL string, a /files/<id> path, or null when there is
// no usable image. Never throws for a missing image - the listing is
// still created.
async function resolveImage(req) {
  let image = req.body && req.body.image;

  if (req.files && req.files.image) {
    const f = Array.isArray(req.files.image) ? req.files.image[0] : req.files.image;
    if (f && f.data) {
      if (cloudinary.isConfigured) {
        image = `data:${f.mimetype || "application/octet-stream"};base64,${f.data.toString("base64")}`;
      } else {
        // Keep the ORIGINAL filename (with its real extension) - never
        // derive an extension from the mimetype: the old code built the
        // name from mimetype.split("/")[1], which mangled .docx files
        // (application/vnd.openxmlformats-officedocument... became a
        // garbage extension).
        return storeFile(f.data, f.mimetype, fixMultipartFilename(f.name));
      }
    } else if (f && f.tempFilePath) {
      image = f.tempFilePath;
    }
  }

  if (!image || typeof image !== "string" || image.startsWith("[object")) return null;
  if (/^https?:\/\//.test(image)) return image; // already hosted (e.g. Cloudinary URL)
  if (/^\/uploads\//.test(image)) return image; // legacy local path (back-compat)
  if (/^\/files\//.test(image)) return image; // already a stored file

  // data: URL (the dashboard form converts the picked file to base64).
  // The form also sends the original filename as imageName, so the
  // downloaded file keeps its real name and extension.
  const dataUrl = image.match(/^data:([^;,]+)?;base64,(.+)$/);
  if (dataUrl) {
    if (!cloudinary.isConfigured) {
      const name =
        req.body && typeof req.body.imageName === "string" && req.body.imageName
          ? req.body.imageName
          : "file";
      return storeFile(
        Buffer.from(dataUrl[2], "base64"),
        dataUrl[1] || "application/octet-stream",
        name
      );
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
