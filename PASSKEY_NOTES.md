# Fingerprint (passkey / WebAuthn) login

Added 2026-12-05. Password login is untouched and keeps working exactly as
before — fingerprint is an **additional** login method.

## Libraries (pinned, verified against the installed packages' .d.ts)

- `@simplewebauthn/server` **14.1.0** — in `server/package.json` (used by the
  serverless function) **and** in root `package.json` (same pattern the old
  `pg` dependency used).
- `@simplewebauthn/browser` **14.0.0** — root `package.json` only (frontend).

## Endpoints (all under `/users`, `server/routes/user.js`)

| Method | Route | Auth | Purpose |
|---|---|---|---|
| POST | `/users/passkey/register/options` | JWT (Bearer) | Registration options + signed challenge token |
| POST | `/users/passkey/register/verify` | JWT (Bearer) | Verify attestation, store the passkey |
| POST | `/users/passkey/login/options` | none | Authentication options + signed challenge token |
| POST | `/users/passkey/login/verify` | none | Verify assertion, return login token |

- `register/options` body: `{}`. Returns `{ options, challengeToken }`.
  `userName`/`userDisplayName` are the user's email; `userID` is the user's
  UUID. `authenticatorSelection` is `{ authenticatorAttachment: "platform",
  residentKey: "preferred", userVerification: "preferred" }` so the phone's
  built-in fingerprint sensor is preferred. `attestationType` is `"none"`.
- `register/verify` body: `{ attestationResponse, challengeToken }`.
  Returns `{ verified: true }`.
- `login/options` body: `{ email }`. Returns `{ options, challengeToken }`
  with `allowCredentials` = the account's stored credential ids. If the
  account has no passkey yet: HTTP 400 `{ error: "لم يتم تسجيل بصمة لهذا
  الحساب بعد" }`.
- `login/verify` body: `{ email, assertionResponse, challengeToken }`.
  Returns the **same shape as password login**: `{ email, token, id }`
  with the normal 3-day JWT. The stored counter is updated on success
  (replay protection).

Auth for the registration endpoints: `Authorization: Bearer <token>` from
`localStorage` `authToken` (the old `authMiddleware` only reads the `jwt`
cookie, which this frontend never sets, so it cannot be used here).

## RP ID / origin

- RP name: `هشام سلطان | المحامي بالنقض`.
- RP ID and expected origin are derived from the `CLIENT_URL` env var
  (canonical domain `https://hesham-sultan-lawyer.vercel.app` → RP ID
  `hesham-sultan-lawyer.vercel.app`). If `CLIENT_URL` is unset, the
  request's `Origin` header is used, else the request's own host (local
  dev). Passkeys are bound to this one domain by design — a passkey
  enrolled on the new domain will not work on the old
  `heshamfront.vercel.app` domain.

## Stateless challenges (Vercel serverless has no shared memory)

The options endpoint signs a short-lived JWT (5 minutes, same
`JWT_SECRET`) carrying `{ type: "passkey-reg" | "passkey-auth", email,
challenge }`. The client sends it back with the verify call; the server
verifies the signature instead of storing the challenge. A token of the
wrong type or for another email is rejected.

## Storage

Each user's passkeys live in their `users` doc as a `passkeys` array:

```json
[{ "id": "<credential id, base64url>",
   "publicKey": "<public key, base64url>",
   "counter": 0, "transports": ["internal"],
   "deviceType": "singleDevice", "backedUp": false,
   "createdAt": "<ISO date>" }]
```

`passkeys` was added to `USER_FIELDS` in `server/models/docModel.js`
(otherwise `updateOne()` would silently drop it as an unknown field).
Re-registering the same credential id replaces the old entry; several
passkeys per user are allowed. No new table, no schema change — the
`doc` JSONB column already holds arbitrary fields.

## Frontend

- Login page (`src/components/login_page/login.jsx`): a
  "دخول بالبصمة" button under the login button. It asks for the email
  first (the server looks up the account's passkeys by email), then runs
  `startAuthentication()` and stores the returned token exactly like
  password login does (same `localStorage` key, same navigation to
  `/add-file`). If the browser has no WebAuthn support the button is
  disabled with a hint. Errors are shown in Arabic (no passkey enrolled,
  fingerprint cancelled, …).
- Navbar (`src/components/nav.jsx`): a "تسجيل بصمة" button, visible only
  when logged in. It calls `register/options` with the auth token, runs
  `startRegistration()`, then `register/verify`, and shows the result
  next to the button in Arabic. The private key never leaves the phone.
- `FingerprintIcon` was added to `src/components/icons.jsx` (same
  stroke style as the other icons) and is used on both buttons.

## Steps the owner must do on his phone after deploy

1. Open https://hesham-sultan-lawyer.vercel.app and log in with the
   password (email `hesham@hesham.app`) — passkeys only work on this
   domain, over HTTPS.
2. Tap **"تسجيل بصمة"** in the top menu. The phone asks for the
   fingerprint — use it.
3. Wait for "تم تسجيل البصمة بنجاح".
4. Log out (خروج).
5. On the login page, type the email, then tap **"دخول بالبصمة"** and use
   the fingerprint. No password needed afterwards; password login stays
   available as a fallback.

## What was tested locally (and what was NOT)

- Local test: `~/workspace/design-polish-staging/passkey-test/test-passkey.js`
  against the mock PostgREST (`mock-postgrest.js`) + the real server
  (`SUPABASE_URL=http://localhost:5433`, throwaway `JWT_SECRET`).
  **18/18 checks passed**, including a full simulated WebAuthn ceremony
  with a real P-256 keypair: registration verified and stored, login
  options returned `allowCredentials`, authentication verified and
  returned the same `{ email, token, id }` shape as password login, the
  stored counter updated to 1, challenge-token JWTs verified, tampered
  responses rejected, and password signup/login unchanged.
- **NOT tested: the real fingerprint ceremony on a physical phone.**
  The simulated authenticator proves the server logic, but only the
  owner's phone can prove the fingerprint prompt, `startRegistration()` /
  `startAuthentication()` in his mobile browser, and the platform
  authenticator flow end to end. If enrollment fails on his phone, the
  likely causes are: not on the canonical domain, HTTP instead of HTTPS,
  or no biometric enrolled on the device — password login still works.
- One test-only lesson, already handled: real browsers return the
  assertion signature DER-encoded (ASN.1); the server library expects
  exactly that and unwraps it itself. Do not convert it to raw R||S.
