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
  residentKey: "required", userVerification: "preferred" }` so the phone's
  built-in fingerprint sensor is preferred AND every new credential is
  discoverable (a resident key) — required for usernameless login
  (changed from `"preferred"` 2026-12-05; a credential enrolled earlier
  with `"preferred"` still works for email-scoped login, but only a
  discoverable credential can be offered without an email).
  `attestationType` is `"none"`.
- `register/verify` body: `{ attestationResponse, challengeToken }`.
  Returns `{ verified: true }`.
- `login/options` body: `{ email? }` — the email is OPTIONAL since
  2026-12-05. With an email: returns `{ options, challengeToken }`
  with `allowCredentials` = the account's stored credential ids; if the
  account has no passkey yet: HTTP 400 `{ error: "لم يتم تسجيل بصمة لهذا
  الحساب بعد" }`. WITHOUT an email: usernameless options with NO
  `allowCredentials` — the browser offers whatever passkey is enrolled
  on the device; the challenge token carries `email: null`. If no user
  anywhere has a passkey, the same Arabic error is returned instead of
  starting a pointless ceremony.
- `login/verify` body: `{ email?, assertionResponse, challengeToken }`.
  The user is resolved two ways: if the challenge token carries an
  email (email-scoped flow), the account is looked up by that email and
  the returned credential id must belong to it; if it carries no email
  (usernameless flow), the account is found by scanning the `users`
  table for the credential id in the assertion (the table is tiny, a
  scan is fine — no new table or index). An unknown credential id
  returns the same generic Arabic error as an unknown email.
  Returns the **same shape as password login**: `{ email, token, id,
  hasPasskey: true }` with the normal 3-day JWT. The stored counter is
  updated on success (replay protection).

Password login also reports whether the account has a passkey:
`POST /users/login` returns `{ email, token, id, hasPasskey }` where
`hasPasskey` is true when the user doc's `passkeys` array is non-empty
(added 2026-12-05 so the login page can offer enrollment right after
login). Passkey login always returns `hasPasskey: true`.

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
wrong type or for another email is rejected. For usernameless login
challenges `email` is `null` — the user is then resolved by credential
id instead of by email.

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
  "دخول بالبصمة" button under the login button. **The email is no
  longer required** (since 2026-12-05): tapping the button with the
  email field empty starts a usernameless ceremony — the browser offers
  the enrolled passkey and the fingerprint prompt appears, logging him
  in directly with no email typed. If an email IS typed, the old
  email-scoped flow runs (allowCredentials = that account's passkeys).
  The button stores the returned token exactly like password login
  does (same `localStorage` key, same navigation to `/add-file`). If
  the browser has no WebAuthn support the button is disabled with a
  hint. Errors are shown in Arabic (no passkey enrolled, fingerprint
  cancelled, …).
- **Passkey autofill (conditional mediation, added 2026-12-05).** The
  email field carries `autoComplete="username webauthn"` and, while the
  login page is open and the browser supports it
  (`browserSupportsWebAuthnAutofill()`), a silent usernameless ceremony
  runs in the background so the browser can offer the enrolled passkey
  as an autofill suggestion on the email field — tapping the suggestion
  logs in directly. It is silent by design: every failure (no autofill
  support, no passkey enrolled anywhere, wrong domain, expired
  5-minute challenge after the page sat open, user dismisses the
  suggestion) is swallowed and the "دخول بالبصمة" button stays the
  visible path. Starting another ceremony (the button, or the password
  form) aborts it automatically via the library's
  `WebAuthnAbortService`; unmounting the page cancels it too. The
  conditional ceremony's verify call is the same usernameless verify
  as the button flow (no email sent).
- **Post-login enrollment prompt (added 2026-12-05)** — after a
  successful PASSWORD login, when the response says `hasPasskey: false`,
  a modal dialog (`src/components/PasskeyPrompt.jsx`, styled in
  `src/css/PasskeyPrompt.css`, navy/gold, RTL, same shape as the shared
  ConfirmDialog) appears BEFORE the normal post-login navigation and
  asks "تسجيل بصمة؟ — هل تريد تسجيل بصمة هذا الجهاز للدخول بها بدل
  كلمة المرور؟". Buttons: "نعم، سجّل بصمتي" and "لاحقًا". "لاحقًا"
  (or backdrop / Escape) closes the dialog and continues the normal
  navigation exactly as before — the prompt never blocks login. "نعم"
  runs the enrollment for the account that just logged in, with visible
  in-dialog status: "جارٍ فتح مستشعر البصمة…" while waiting, "تم
  تسجيل البصمة بنجاح" then auto-continues (a "متابعة" button continues
  immediately), a clear Arabic error + "إعادة المحاولة" on failure, and
  "تم إلغاء تسجيل البصمة" with retry/dismiss if the system fingerprint
  prompt is cancelled. If the browser has no WebAuthn support the
  dialog says so plainly ("متصفح هذا الجهاز لا يدعم تسجيل البصمة —
  افتح الموقع من متصفح Chrome") instead of failing silently. The
  dialog appears once per password login only, never on later page
  loads, and never for passkey logins (they already have a passkey).
- **Shared ceremony helper** (`src/utils/passkey.js`):
  `registerPasskey(token)` runs options → `startRegistration()` →
  verify and returns `{ ok: true }` or `{ ok: false, error,
  cancelled?, unsupported? }`. Both the prompt and the navbar button
  use it, so the two enrollment paths cannot drift.
- Navbar (`src/components/nav.jsx`): a "تسجيل بصمة" button, visible only
  when logged in. It calls the shared `registerPasskey()` helper and
  shows the result next to the button in Arabic (including the clear
  "browser does not support" message). The private key never leaves the
  phone. Kept as a fallback — the post-login dialog is the main
  enrollment path.
- `FingerprintIcon` was added to `src/components/icons.jsx` (same
  stroke style as the other icons) and is used on both buttons and in
  the prompt dialog.

## Troubleshooting: "nothing opens" when tapping تسجيل بصمة

Reported 2026-12-05 by the owner: tapping the navbar button showed
nothing. Causes, in order — #1 is now confirmed, not just likely:

1. **Wrong domain — the confirmed cause (2026-12-05 14:14 EET).**
   The owner tried to enroll while on the OLD domain
   `heshamfront.vercel.app` (visible in his screenshot's address bar).
   The RP ID is `hesham-sultan-lawyer.vercel.app`, so the browser
   rejects the ceremony with a SecurityError (the RP ID is not a
   suffix of the page origin) and the UI showed only the generic
   "تعذّر تسجيل البصمة، حاول مرة أخرى". The old domain still serves
   the site, so this trap stays open. Fix (commit after 4319a52c):
   `src/utils/passkey.js` now compares `options.rp.id` (enrollment)
   with `window.location.hostname` BEFORE calling
   `startRegistration()`, and `login.jsx` does the same with
   `options.rpId` before `startAuthentication()`; a SecurityError in
   either catch is mapped to the same message as a safety net. The
   user now sees, in plain Arabic, naming both domains:
   "أنت تفتح الموقع من <current> — افتح الموقع من <rpId> لاستخدام
   البصمة" — in the post-login dialog (with retry/dismiss), in the
   login page's passkey error area, and in the navbar button's message
   area (it uses the shared helper, so it got the fix for free). The
   RP ID itself was NOT changed; it stays the canonical new domain.
2. **The button and its message live inside the collapsed hamburger
   menu on mobile.** The fingerprint prompt may have opened (or an
   error message shown) while the menu was closed, so nothing was
   visible. The post-login dialog above fixes this: it is a centered
   modal, visible on any screen size, with status text inside it.
3. **In-app browsers (WhatsApp / Facebook / etc.) often have no
   WebAuthn support.** `startRegistration()` then throws immediately
   and no system prompt ever appears. The helper now detects this
   first (`browserSupportsWebAuthn()`) and the dialog/button say
   plainly "متصفح هذا الجهاز لا يدعم تسجيل البصمة — افتح الموقع من
   متصفح Chrome". Open the site in Chrome itself.
4. **No biometric enrolled on the device.** The platform authenticator
   needs a fingerprint (or other screen lock) set up in the phone's
   settings first; without one the system prompt cannot appear.
5. **The `register/options` endpoint had never been exercised against
   the live server before this change** — only against the local mock.
   If the dialog reports a server error on the live site, that is the
   first place to look (Vercel runtime logs, `[db]` lines).
- In all cases password login keeps working as the fallback.

## Steps the owner must do on his phone after deploy

1. Open https://hesham-sultan-lawyer.vercel.app and log in with the
   password (email `hesham@hesham.app`) — passkeys only work on this
   domain, over HTTPS. **Open the link in Chrome itself, not inside
   WhatsApp/Facebook** (in-app browsers often cannot do fingerprints).
2. Right after login a dialog asks **"تسجيل بصمة؟"** — tap
   **"نعم، سجّل بصمتي"**. The phone asks for the fingerprint — use it.
3. Wait for "تم تسجيل البصمة بنجاح" (the page then continues to the
   files page by itself).
4. Log out (خروج).
5. On the login page, tap **"دخول بالبصمة"** directly — **no email
   needed**: the browser offers the enrolled passkey, use the
   fingerprint, and you are in. (Typing the email first still works —
   it just scopes the ceremony to that account.) No password needed
   afterwards; password login stays available as a fallback. The
   enrolled passkey may also appear as a suggestion on the email field
   itself — tapping it logs in too.
- The old "تسجيل بصمة" button in the top menu still works as a
  fallback (it is inside the hamburger menu on mobile, so open the
  menu first).

## What was tested locally (and what was NOT)

- Local test: `~/workspace/design-polish-staging/passkey-test/test-passkey.js`
  (boot it with `node run-passkey-test.js`, which starts the mock
  PostgREST + the real server) against the mock PostgREST
  (`mock-postgrest.js`) + the real server
  (`SUPABASE_URL=http://localhost:5433`, throwaway `JWT_SECRET`).
  **29/29 checks passed**, including a full simulated WebAuthn ceremony
  with a real P-256 keypair: registration verified and stored, login
  options returned `allowCredentials`, authentication verified and
  returned the same `{ email, token, id }` shape as password login, the
  stored counter updated to 1, challenge-token JWTs verified, tampered
  responses rejected, and password signup/login unchanged. The three
  new checks cover the post-login prompt's server side: password login
  on a fresh account returns `hasPasskey: false`, after enrollment it
  returns `hasPasskey: true`, and passkey login/verify returns
  `hasPasskey: true`. The eight newest checks cover usernameless login:
  registration options require `residentKey: "required"`; usernameless
  login/options with no passkeys anywhere returns the same Arabic error;
  usernameless login/options returns options with no `allowCredentials`
  and a challenge token carrying `email: null`; usernameless
  login/verify (no email sent) returns the correct user + a working
  token and updates the counter to 2; an unknown credential id returns
  the generic Arabic error. The reset-test harness still passes too
  (**19/19**).
- **NOT tested: the React login page itself.** The harness exercises
  the HTTP layer only; the button-without-email flow, the passkey
  autofill ceremony, and the `PasskeyPrompt` dialog logic were verified
  by code review + a passing production build, and the autofill
  strings (`username webauthn`, `useBrowserAutofill`,
  `WebAuthnAbortService`) were confirmed present in the built bundle.
  Only a real phone can prove the fingerprint prompt, the
  discoverable-credential offer, and the autofill suggestion end to
  end.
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
