// Node 22+ removed Buffer.SlowBuffer, which the old jsonwebtoken/jwa
// dependency (buffer-equal-constant-time) still reads at import time.
// Polyfill it before any route requires jsonwebtoken, or the function
// crashes with "Cannot read properties of undefined (reading 'prototype')".
const _buffer = require("buffer");
if (!_buffer.SlowBuffer) {
  _buffer.SlowBuffer = class SlowBuffer extends _buffer.Buffer {};
}
// Vercel serverless entry point: re-export the Express app.
// Vercel routes /api/* and the data routes (/newcars, /memos, ...) here
// via vercel.json rewrites; static files are served by Vercel itself.
const app = require("../server/index");
module.exports = app;
