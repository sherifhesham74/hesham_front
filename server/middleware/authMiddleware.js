const jwt = require("jsonwebtoken");

// API auth: returns 401 JSON (the old code did res.redirect("/login"),
// which makes no sense for a JSON API and leaked a hardcoded secret).
const requireAuth = (req, res, next) => {
  const token = req.cookies && req.cookies.jwt;
  const secret = process.env.JWT_SECRET || process.env.SECRET;
  if (!token) return res.status(401).json({ error: "Authentication required" });
  if (!secret) return res.status(500).json({ error: "JWT_SECRET is not set" });
  jwt.verify(token, secret, (err, decodedToken) => {
    if (err) return res.status(401).json({ error: "Invalid or expired token" });
    req.user = decodedToken;
    next();
  });
};

module.exports = { requireAuth };
