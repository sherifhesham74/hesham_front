import axios from "axios";

// Same-origin by default: in production the Express server serves the
// React build, so API calls go to the same host ("/newcars", ...).
// Set REACT_APP_API_URL only if the API lives on a different origin,
// e.g. REACT_APP_API_URL=https://api.example.com
export const API_BASE = (process.env.REACT_APP_API_URL || "").replace(/\/$/, "");

const api = axios.create({ baseURL: API_BASE });
export default api;

// Images in the DB are a mix of:
//  - full Cloudinary URLs  ("https://res.cloudinary.com/...") -> use as-is
//  - local filenames        ("1699..._photo.jpg")            -> /uploads/<name> via the API origin
//  - frontend assets        ("/logo512.png", "/static/...")  -> use as-is
export function resolveImage(src) {
  if (!src) return "";
  if (Array.isArray(src)) src = src[0];
  if (!src || typeof src !== "string") return "";
  if (/^(https?:|data:|blob:)/.test(src) || src.startsWith("/")) return src;
  const clean = src.replace(/^\/+/, "");
  return API_BASE ? `${API_BASE}/uploads/${clean}` : `/uploads/${clean}`;
}
