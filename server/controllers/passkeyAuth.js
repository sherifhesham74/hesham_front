// Passkey (WebAuthn / fingerprint) login for the Hesham Sultan site.
//
// An ADDITIONAL login method: password login (server/controllers/userAuth.js)
// is untouched. A passkey is the phone's built-in platform authenticator
// (fingerprint sensor); the private key never leaves the device, the server
// only stores the public key.
//
// STATELESS challenges (Vercel serverless has no shared memory): the
// options endpoint signs a short-lived JWT (5 minutes, same JWT_SECRET)
// carrying { type, email, challenge }; the client sends it back with the
// verify call and the server verifies the signature instead of storing
// the challenge anywhere. `email` is null for usernameless
// (discoverable-credential) login challenges — the user is then resolved
// by the credential id in the assertion instead of by email.
//
// Storage: each user's passkeys live in their `users` doc as a `passkeys`
// array [{ id, publicKey (base64url), counter, transports, deviceType,
// backedUp, createdAt }]. `passkeys` is in USER_FIELDS (docModel.js) so
// updateOne() keeps it. Re-registering the same credential id replaces
// the old entry; several passkeys per user are allowed.
//
// RP name / ID / origin: derived from CLIENT_URL (the canonical domain).
// If CLIENT_URL is unset, the request's Origin header is used instead.
// Passkeys are bound to this one domain by design.
//
// Library: @simplewebauthn/server 14.1.0 (see its .d.ts for the exact
// shapes used here: generateRegistrationOptions takes userID as a
// Uint8Array; verify*Response returns { verified, registrationInfo |
// authenticationInfo }).
const jwt = require("jsonwebtoken");
const {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} = require("@simplewebauthn/server");
const User = require("../models/user");
const { createToken } = require("./userAuth");

const RP_NAME = "هشام سلطان | المحامي بالنقض";
const CHALLENGE_TTL_SECONDS = 300; // 5 minutes

function getSecret() {
  const secret = process.env.JWT_SECRET || process.env.SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return secret;
}

// RP config for this request: origin is CLIENT_URL when set, else the
// request Origin header, else the request's own host (local dev).
function getRpConfig(req) {
  const clientUrl = String(process.env.CLIENT_URL || "").replace(/\/+$/, "");
  let origin = clientUrl;
  if (!origin && req.headers.origin) {
    origin = String(req.headers.origin).replace(/\/+$/, "");
  }
  if (!origin) {
    origin = `${req.protocol}://${req.get("host")}`;
  }
  let rpID = "";
  try {
    rpID = new URL(origin).hostname;
  } catch (_) {
    rpID = req.hostname || "localhost";
  }
  return { rpName: RP_NAME, rpID, origin };
}

// --- stateless challenge token (JWT, 5 min) ---
function signChallenge({ type, email, challenge }) {
  return jwt.sign({ type, email, challenge }, getSecret(), {
    expiresIn: CHALLENGE_TTL_SECONDS,
  });
}

function readChallengeToken(token, expectedType) {
  const decoded = jwt.verify(token, getSecret());
  // `email` is NOT required here: usernameless login challenges carry
  // email: null, and the user is resolved by credential id instead.
  // Callers that need an email check it themselves (register/verify
  // compares decoded.email with the logged-in user; login/verify
  // compares it with the body email when one was given).
  if (
    !decoded ||
    decoded.type !== expectedType ||
    !decoded.challenge
  ) {
    throw new Error("Invalid challenge token");
  }
  return decoded;
}

// --- auth for the registration endpoints ---
// The frontend keeps its login token in localStorage `authToken` and sends
// it as Authorization: Bearer <token> (the old authMiddleware only reads
// the `jwt` cookie, which this frontend never sets, so it cannot be used
// here). Falls back to the cookie for compatibility.
async function requireBearerUser(req, res) {
  const header = req.headers.authorization || "";
  const cookieToken = req.cookies && req.cookies.jwt;
  const token = header.startsWith("Bearer ") ? header.slice(7) : cookieToken;
  if (!token) {
    res.status(401).json({ error: "Authentication required" });
    return null;
  }
  let decoded;
  try {
    decoded = jwt.verify(token, getSecret());
  } catch (_) {
    res.status(401).json({ error: "Invalid or expired token" });
    return null;
  }
  if (!decoded || !decoded._id) {
    res.status(401).json({ error: "Invalid or expired token" });
    return null;
  }
  const user = await User.findById(decoded._id);
  if (!user) {
    res.status(401).json({ error: "Invalid or expired token" });
    return null;
  }
  return user;
}

// --- passkey storage (base64url public key <-> Uint8Array for the lib) ---
function toStoredPasskey(registrationInfo) {
  const cred = registrationInfo.credential;
  return {
    id: cred.id,
    publicKey: Buffer.from(cred.publicKey).toString("base64url"),
    counter: cred.counter,
    transports: cred.transports || [],
    deviceType: registrationInfo.credentialDeviceType,
    backedUp: registrationInfo.credentialBackedUp,
    createdAt: new Date().toISOString(),
  };
}

function toWebAuthnCredential(stored) {
  return {
    id: stored.id,
    publicKey: Buffer.from(stored.publicKey, "base64url"),
    counter: stored.counter,
    transports: stored.transports,
  };
}

function getPasskeys(user) {
  return Array.isArray(user.passkeys) ? user.passkeys : [];
}

// POST /users/passkey/register/options — auth required.
// Returns registration options + the signed challenge token.
async function passkeyRegisterOptions(req, res) {
  try {
    const user = await requireBearerUser(req, res);
    if (!user) return; // 401 already sent
    const { rpName, rpID } = getRpConfig(req);
    const existing = getPasskeys(user);
    const options = await generateRegistrationOptions({
      rpName,
      rpID,
      userName: user.email,
      userID: new TextEncoder().encode(user._id),
      userDisplayName: user.email,
      attestationType: "none",
      excludeCredentials: existing.map((p) => ({
        id: p.id,
        transports: p.transports,
      })),
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        // "required" makes every new credential discoverable (a resident
        // key), so it can be used for usernameless login — the browser
        // offers the enrolled passkey without the user typing an email.
        residentKey: "required",
        userVerification: "preferred",
      },
    });
    const challengeToken = signChallenge({
      type: "passkey-reg",
      email: user.email,
      challenge: options.challenge,
    });
    res.json({ options, challengeToken });
  } catch (err) {
    res.status(500).json({ error: err.message || "تعذّر إنشاء خيارات التسجيل" });
  }
}

// POST /users/passkey/register/verify — auth required.
// Body: { attestationResponse, challengeToken }.
async function passkeyRegisterVerify(req, res) {
  try {
    const user = await requireBearerUser(req, res);
    if (!user) return; // 401 already sent
    const { attestationResponse, challengeToken } = req.body || {};
    if (!attestationResponse || !challengeToken) {
      return res.status(400).json({ error: "بيانات التسجيل غير مكتملة" });
    }
    let challenge;
    try {
      const decoded = readChallengeToken(challengeToken, "passkey-reg");
      if (decoded.email !== user.email) {
        return res.status(400).json({ error: "رمز التحقق غير صالح" });
      }
      challenge = decoded.challenge;
    } catch (_) {
      return res.status(400).json({ error: "انتهت صلاحية التسجيل، حاول مرة أخرى" });
    }
    const { rpID, origin } = getRpConfig(req);
    let verification;
    try {
      verification = await verifyRegistrationResponse({
        response: attestationResponse,
        expectedChallenge: challenge,
        expectedOrigin: origin,
        expectedRPID: rpID,
        requireUserVerification: true,
      });
    } catch (_) {
      return res.status(400).json({ error: "تعذّر التحقق من البصمة، حاول مرة أخرى" });
    }
    if (!verification.verified || !verification.registrationInfo) {
      return res.status(400).json({ error: "تعذّر التحقق من البصمة، حاول مرة أخرى" });
    }
    const stored = toStoredPasskey(verification.registrationInfo);
    const list = getPasskeys(user).filter((p) => p.id !== stored.id);
    list.push(stored);
    await User.updateOne({ _id: user._id }, { passkeys: list });
    res.json({ verified: true });
  } catch (err) {
    res.status(500).json({ error: err.message || "تعذّر حفظ البصمة" });
  }
}

// POST /users/passkey/login/options — no auth. Body: { email? }.
// With an email: current behavior — allowCredentials = that account's
// stored passkeys; 400 with an Arabic message when the account has no
// passkey yet (unknown email gives the same message, no enumeration
// leak). WITHOUT an email: usernameless (discoverable-credential)
// options with no allowCredentials — the browser offers whatever
// passkey is enrolled on the device; the challenge token carries
// email: null and login/verify resolves the user by credential id.
// If no user anywhere has a passkey, the same Arabic error is
// returned so the client does not start a pointless ceremony.
async function passkeyLoginOptions(req, res) {
  try {
    const { email } = req.body || {};
    const trimmed = (email || "").trim();
    const { rpID } = getRpConfig(req);
    if (trimmed) {
      const user = await User.findOne({ email: trimmed });
      const passkeys = user ? getPasskeys(user) : [];
      if (!user || passkeys.length === 0) {
        return res
          .status(400)
          .json({ error: "لم يتم تسجيل بصمة لهذا الحساب بعد" });
      }
      const options = await generateAuthenticationOptions({
        rpID,
        allowCredentials: passkeys.map((p) => ({
          id: p.id,
          transports: p.transports,
        })),
        userVerification: "preferred",
      });
      const challengeToken = signChallenge({
        type: "passkey-auth",
        email: user.email,
        challenge: options.challenge,
      });
      return res.json({ options, challengeToken });
    }
    // Usernameless: only worth offering if at least one passkey exists.
    const all = await User.find();
    if (!all.some((u) => getPasskeys(u).length > 0)) {
      return res
        .status(400)
        .json({ error: "لم يتم تسجيل بصمة لهذا الحساب بعد" });
    }
    const options = await generateAuthenticationOptions({
      rpID,
      userVerification: "preferred",
    });
    const challengeToken = signChallenge({
      type: "passkey-auth",
      email: null,
      challenge: options.challenge,
    });
    res.json({ options, challengeToken });
  } catch (err) {
    res.status(500).json({ error: err.message || "تعذّر إنشاء خيارات الدخول" });
  }
}

// POST /users/passkey/login/verify — no auth.
// Body: { email?, assertionResponse, challengeToken }.
// The user is resolved two ways: if the challenge token carries an
// email (email-scoped flow), the account is looked up by that email
// and the returned credential id must belong to it; if it carries no
// email (usernameless flow), the account is found by scanning the
// users table for the credential id in the assertion (the table is
// tiny, a scan is fine). Unknown credential id returns the same
// generic Arabic error as unknown email. Returns the SAME shape as
// password login: { email, token, id, hasPasskey } (hasPasskey is
// always true here — the user just logged in with one).
async function passkeyLoginVerify(req, res) {
  try {
    const { email, assertionResponse, challengeToken } = req.body || {};
    if (!assertionResponse || !challengeToken) {
      return res.status(400).json({ error: "بيانات الدخول غير مكتملة" });
    }
    let decoded;
    try {
      decoded = readChallengeToken(challengeToken, "passkey-auth");
    } catch (_) {
      return res.status(400).json({ error: "انتهت صلاحية الدخول، حاول مرة أخرى" });
    }
    let user = null;
    let stored = null;
    if (decoded.email) {
      // Email-scoped flow: the body email must match the token.
      const bodyEmail = (email || "").trim();
      if (!bodyEmail || decoded.email !== bodyEmail) {
        return res.status(400).json({ error: "رمز التحقق غير صالح" });
      }
      user = await User.findOne({ email: bodyEmail });
      const passkeys = user ? getPasskeys(user) : [];
      stored = passkeys.find((p) => p.id === assertionResponse.id);
    } else {
      // Usernameless flow: resolve the account by credential id.
      const all = await User.find();
      for (const candidate of all) {
        const found = getPasskeys(candidate).find(
          (p) => p.id === assertionResponse.id
        );
        if (found) {
          user = candidate;
          stored = found;
          break;
        }
      }
    }
    if (!user || !stored) {
      return res
        .status(400)
        .json({ error: "هذه البصمة غير مسجلة لهذا الحساب" });
    }
    const challenge = decoded.challenge;
    const { rpID, origin } = getRpConfig(req);
    let verification;
    try {
      verification = await verifyAuthenticationResponse({
        response: assertionResponse,
        expectedChallenge: challenge,
        expectedOrigin: origin,
        expectedRPID: rpID,
        credential: toWebAuthnCredential(stored),
        requireUserVerification: true,
      });
    } catch (_) {
      return res.status(400).json({ error: "تعذّر التحقق من البصمة، حاول مرة أخرى" });
    }
    if (!verification.verified || !verification.authenticationInfo) {
      return res.status(400).json({ error: "تعذّر التحقق من البصمة، حاول مرة أخرى" });
    }
    // Update the stored counter (replay protection) and log the user in
    // exactly like password login does.
    const newCounter = verification.authenticationInfo.newCounter;
    const passkeys = getPasskeys(user);
    const updated = passkeys.map((p) =>
      p.id === stored.id ? { ...p, counter: newCounter } : p
    );
    await User.updateOne({ _id: user._id }, { passkeys: updated });
    const token = createToken(user._id);
    res.status(200).json({ email: user.email, token, id: user._id, hasPasskey: true });
  } catch (err) {
    res.status(500).json({ error: err.message || "تعذّر تسجيل الدخول بالبصمة" });
  }
}

module.exports = {
  passkeyRegisterOptions,
  passkeyRegisterVerify,
  passkeyLoginOptions,
  passkeyLoginVerify,
};
