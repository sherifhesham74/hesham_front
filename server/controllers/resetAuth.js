// Self-service password reset, guarded by a master recovery PIN.
//
// The owner has no email service, so recovery uses ONE 6-digit PIN he
// chooses. Only its bcrypt hash is stored, in the RESET_PIN_HASH env var
// (set in Vercel) — the PIN itself is never stored anywhere. If the env
// var is unset, the endpoint refuses with a clear Arabic error.
//
// Passwords are bcrypt hashes and can never be retrieved, only replaced:
// a successful reset replaces the stored hash with a hash of the new
// password. The new password must pass the same strength rule as signup
// (validator.isStrongPassword default: 8+ chars, upper, lower, digit,
// symbol).
//
// Lockout: 5 wrong PINs lock reset attempts for 15 minutes (HTTP 429).
// The lockout state lives on the user doc (resetAttempts /
// resetLockedUntil), so it survives serverless restarts. The generic
// error is identical for a missing email and a wrong PIN, so the
// endpoint never reveals whether an email exists.
const bcrypt = require("bcryptjs");
const validator = require("validator");
const User = require("../models/user");

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const GENERIC_ERROR = "بيانات الاسترداد غير صحيحة";

async function forgotPassword(req, res) {
  try {
    const pinHash = process.env.RESET_PIN_HASH;
    if (!pinHash) {
      return res
        .status(400)
        .json({ error: "لم يتم إعداد رقم الاسترداد بعد" });
    }
    const { email, pin, newPassword } = req.body || {};
    if (!email || !pin || !newPassword) {
      return res.status(400).json({ error: GENERIC_ERROR });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: GENERIC_ERROR });

    const now = Date.now();
    const lockedUntil = user.resetLockedUntil
      ? Date.parse(user.resetLockedUntil)
      : 0;
    if (lockedUntil && lockedUntil > now) {
      return res
        .status(429)
        .json({ error: "حاول مرة أخرى بعد قليل" });
    }

    const pinOk = await bcrypt.compare(String(pin), pinHash);
    if (!pinOk) {
      const attempts = (user.resetAttempts || 0) + 1;
      const patch = { resetAttempts: attempts };
      if (attempts >= MAX_ATTEMPTS) {
        // Lock the account for 15 minutes and reset the counter so a
        // fresh window starts once the lock expires.
        patch.resetLockedUntil = new Date(
          now + LOCK_MINUTES * 60 * 1000
        ).toISOString();
        patch.resetAttempts = 0;
      } else if (lockedUntil) {
        // A stale (expired) lock is cleared by the next failed attempt.
        patch.resetLockedUntil = null;
      }
      await User.updateOne({ _id: user._id }, patch);
      return res.status(400).json({ error: GENERIC_ERROR });
    }

    if (!validator.isStrongPassword(newPassword)) {
      return res
        .status(400)
        .json({ error: "كلمة المرور الجديدة غير قوية بما يكفي" });
    }

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(newPassword, salt);
    await User.updateOne(
      { _id: user._id },
      { password: hash, resetAttempts: 0, resetLockedUntil: null }
    );
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

module.exports = { forgotPassword };
