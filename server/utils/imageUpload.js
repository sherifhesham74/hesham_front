const cloudinary = require("../config/cloudinary");

// Resolve an image for a listing POST from any of the shapes the app sends:
//  - multipart file via express-fileupload: req.files.image (dashboard FormData)
//  - JSON body: req.body.image as a Cloudinary/base64/data URL or a plain URL
// Returns a hosted URL string, or null when there is no usable image.
// Never throws for a missing image - the listing is still created.
async function resolveImage(req) {
  let image = req.body && req.body.image;

  if (req.files && req.files.image) {
    const f = Array.isArray(req.files.image) ? req.files.image[0] : req.files.image;
    if (f && f.data) {
      image = `data:${f.mimetype || "image/jpeg"};base64,${f.data.toString("base64")}`;
    } else if (f && f.tempFilePath) {
      image = f.tempFilePath;
    }
  }

  if (!image || typeof image !== "string" || image.startsWith("[object")) return null;
  if (/^https?:\/\//.test(image)) return image; // already hosted (e.g. Cloudinary URL)
  if (!cloudinary.isConfigured) return null; // nothing to host it with

  const opts = { resource_type: "auto", type: "upload" };
  if (process.env.CLOUDINARY_UPLOAD_PRESET) opts.upload_preset = process.env.CLOUDINARY_UPLOAD_PRESET;
  const result = await cloudinary.uploader.upload(image, opts);
  return result.secure_url || result.url || null;
}

module.exports = { resolveImage };
