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

// The passkey RP ID is the canonical domain (from CLIENT_URL on the
// server). The site is also still served on the old domain, and a
// WebAuthn ceremony on any other origin is rejected by the browser with
// a SecurityError because the RP ID is not a suffix of the page origin.
// Tell the user plainly which domain they are on and which one to open
// instead of the generic failure. Neutral wording so the same message
// fits both enrollment and login.
export function domainMismatchMessage(rpId) {
  return `أنت تفتح الموقع من ${window.location.hostname} — افتح الموقع من ${rpId} لاستخدام البصمة`;
}

// Read the RP ID out of a WebAuthn options object, whatever its shape:
// registration options carry it as options.rp.id, authentication
// options as options.rpId.
export function getRpIdFromOptions(options) {
  if (!options) return "";
  if (options.rpId) return options.rpId;
  if (options.rp && options.rp.id) return options.rp.id;
  return "";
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
  // Kept outside the try so the SecurityError safety net below can name
  // the correct domain even when the ceremony itself throws.
  let rpId = "";
  try {
    const headers = { Authorization: `Bearer ${token}` };
    const optRes = await api.post("/users/passkey/register/options", {}, { headers });
    rpId = getRpIdFromOptions(optRes.data.options);
    if (rpId && rpId !== window.location.hostname) {
      return { ok: false, error: domainMismatchMessage(rpId) };
    }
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
    if (err && err.name === "SecurityError" && rpId) {
      return { ok: false, error: domainMismatchMessage(rpId) };
    }
    return {
      ok: false,
      error:
        (err.response && err.response.data && err.response.data.error) ||
        "تعذّر تسجيل البصمة، حاول مرة أخرى",
    };
  }
}
