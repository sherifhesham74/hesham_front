# Forgot password (self-service reset with a master recovery PIN)

Added 2026-12-05. Password login, passkey login and signup are untouched.

## Why a PIN, not email

The site has no email service, so a forgotten password cannot be emailed.
Instead the owner picks ONE 6-digit recovery PIN. Anyone who knows the PIN
plus an account email can set a new password for that account — so keep
the PIN private, exactly like a password.

## Endpoint

| Method | Route | Auth | Body |
|---|---|---|---|
| POST | `/users/forgot-password` | none | `{ email, pin, newPassword }` |

Steps, in order:
1. If the `RESET_PIN_HASH` env var is unset: HTTP 400
   `{ error: "لم يتم إعداد رقم الاسترداد بعد" }` — nothing happens.
2. Look up the user by email. A missing email and a wrong PIN return the
   SAME generic error (HTTP 400, `"بيانات الاسترداد غير صحيحة"`), so the
   endpoint never reveals whether an email exists.
3. Lockout check: if the user doc's `resetLockedUntil` is in the future,
   HTTP 429 `{ error: "حاول مرة أخرى بعد قليل" }` — the PIN is not
   checked at all while locked.
4. The PIN is checked with `bcrypt.compare(pin, RESET_PIN_HASH)`. On
   failure `resetAttempts` increments; at 5 failures the account locks
   for 15 minutes (`resetLockedUntil` = now + 15 min) and the counter
   resets so a fresh window starts after the lock expires.
5. On PIN success the new password must pass the same strength rule as
   signup (`validator.isStrongPassword` default: 8+ chars, upper, lower,
   digit, symbol), otherwise HTTP 400
   `{ error: "كلمة المرور الجديدة غير قوية بما يكفي" }`.
6. On success the stored bcrypt hash is replaced with a hash of the new
   password, `resetAttempts` / `resetLockedUntil` are cleared, and the
   endpoint returns `{ ok: true }`. The old password stops working
   immediately.

Lockout state lives on the user doc (`resetAttempts`,
`resetLockedUntil`) — both were added to `USER_FIELDS` in
`server/models/docModel.js`, otherwise `updateOne()` would silently drop
them. No new table, no schema change.

## The PIN hash (RESET_PIN_HASH)

- The PIN itself is NEVER stored. Only its bcrypt hash lives in the env
  var `RESET_PIN_HASH` (Vercel → Project Settings → Environment
  Variables, Production + Preview).
- Produce the hash from the chosen 6-digit PIN, e.g. in Node:
  `require("bcryptjs").hash("123456", 10).then(console.log)`
  (any bcrypt hash of the PIN works; cost 10 like the password hashes).
- To change the PIN later, generate a new hash, replace the env var and
  redeploy. The old PIN stops working as soon as the new deploy is live.

## Frontend

Login page (`src/components/login_page/login.jsx`): a "نسيت كلمة
المرور؟" link under the login button swaps the login form for a reset
form — البريد الإلكتروني (prefilled from the login email field), رقم
الاسترداد (PIN, numeric, 6 digits max), كلمة المرور الجديدة, تأكيد كلمة
المرور الجديدة. Client-side it requires all fields and matching new
passwords, then calls the endpoint. On success it switches back to the
login form with "تم تغيير كلمة المرور، سجّل دخولك بالكلمة الجديدة". A
"رجوع لتسجيل الدخول" link returns to the login form.

## Setup steps for the owner (after this code is deployed)

1. Choose a 6-digit PIN and keep it private (do not share it with
   anyone who should not reset passwords).
2. Generate its bcrypt hash (see above) and set `RESET_PIN_HASH` in
   Vercel (Production + Preview).
   **Update 2026-12-05 ~12:51 EET: the parent agent already set
   `RESET_PIN_HASH` in Vercel (Production + Preview, verified on the
   settings page) — no redeploy has happened yet, so nothing more to
   set; the next deploy picks it up.**
3. Redeploy (any push to `main` triggers it). Until the redeploy, the
   endpoint answers "لم يتم إعداد رقم الاسترداد بعد".
4. Test: on the login page tap "نسيت كلمة المرور؟", enter an account
   email, the PIN, and a new strong password — then log in with it.

## What was tested locally (and what was NOT)

- Local test: `~/workspace/design-polish-staging/reset-test/test-reset.js`
  against the mock PostgREST + the real server (throwaway `JWT_SECRET`,
  `RESET_PIN_HASH` = bcrypt hash of `"123456"`). **19/19 checks passed**:
  missing env var → clear Arabic error; wrong PIN → generic error and
  attempts increment; 5 wrong PINs → locked (429) and a correct PIN
  during lockout is still rejected; correct PIN + weak password →
  rejected; correct PIN + strong password → success, login with the new
  password works and the old one stops working; attempts/lockout cleared
  after success; password signup/login unchanged.
- **NOT tested: the live Vercel env var.** The code reads
  `RESET_PIN_HASH` from the environment. Per the parent agent's note,
  the hash is already set in Vercel (Production + Preview, ~12:51 EET)
  and only the redeploy is pending — after this code is pushed and
  deployed, the live endpoint should work. It has not been verified
  live yet; test it on a throwaway account first (reset, then log in
  with the new password).
