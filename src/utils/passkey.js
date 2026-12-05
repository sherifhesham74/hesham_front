// Shared WebAuthn registration ceremony (options -> startRegistration ->
// verify), used by BOTH the post-login prompt (PasskeyPrompt.jsx) and the
// navbar "تسجيل بصمة" button (nav.jsx), so the two enrollment paths cannot
// drift apart. The phone's platform authenticator (fingerprint) is used;
// the private key never leaves the device, the server only stores the
// public key.
//
// token: the login JWT from localStorage `authToken`.
// Returns { ok: true } on success, or
//   { ok: false, error: "<Arabic message>", cancelled?: true, unsupported?: true }
// on failure. `cancelled` means the user dismissed the system fingerprint
// prompt (NotAllowedError); `unsupported` means this browser has no
// WebAuthn support at all (e.g. an in-app WebView) — in both cases the
// caller must say so in plain Arabic, never fail silently.
import { startRegistration, browserSupportsWebAuthn } from "@simplewebauthn/browser";
import api from "../api";

export function isWebAuthnSupported() {
  return browserSupportsWebAuthn();
}

export async function registerPasskey(token) {
  if (!browserSupportsWebAuthn()) {
    return {
      ok: false,
      unsupported: true,
      error:
        "متصفح هذا الجهاز لا يدعم تسجيل البصمة — افتح الموقع من متصفح Chrome",
    };
  }
  try {
    const headers = { Authorization: `Bearer ${token}` };
    const optRes = await api.post("/users/passkey/register/options", {}, { headers });
    const attestation = await startRegistration({
      optionsJSON: optRes.data.options,
    });
    const verifyRes = await api.post(
      "/users/passkey/register/verify",
      {
        attestationResponse: attestation,
        challengeToken: optRes.data.challengeToken,
      },
      { headers }
    );
    if (verifyRes.data && verifyRes.data.verified) {
      return { ok: true };
    }
    return {
      ok: false,
      error: (verifyRes.data && verifyRes.data.error) || "تعذّر تسجيل البصمة",
    };
  } catch (err) {
    if (err && err.name === "NotAllowedError") {
      return { ok: false, cancelled: true, error: "تم إلغاء تسجيل البصمة" };
    }
    return {
      ok: false,
      error:
        (err.response && err.response.data && err.response.data.error) ||
        "تعذّر تسجيل البصمة، حاول مرة أخرى",
    };
  }
}
