const cloudinary = require("cloudinary").v2;

const configured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
);

if (configured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
} else {
  console.warn(
    "[cloudinary] CLOUDINARY_* env vars not set - image uploads will be skipped and listings will be saved without a hosted image URL."
  );
}

// Attach a flag the routes can check.
cloudinary.isConfigured = configured;
module.exports = cloudinary;
