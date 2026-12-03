// Vercel serverless entry point: re-export the Express app.
// Vercel routes /api/* and the data routes (/newcars, /memos, ...) here
// via vercel.json rewrites; static files are served by Vercel itself.
const app = require("../server/index");
module.exports = app;
