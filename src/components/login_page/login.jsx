import api from "../../api";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { startAuthentication, browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { domainMismatchMessage, getRpIdFromOptions } from "../../utils/passkey";
import { FingerprintIcon } from "../icons";
import PasskeyPrompt from "../PasskeyPrompt";
import "../../css/login_page/login.css";

export default function Login() {
  const [errorValue, seterrorValue] = useState("");
  const [passkeyError, setPasskeyError] = useState("");
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [webauthnSupported, setWebauthnSupported] = useState(true);

  // Self-service password reset, guarded by the master recovery PIN
  // (RESET_PIN_HASH env var on the server). Swaps the login form for a
  // reset form; on success it switches back with a success message.
  const [showReset, setShowReset] = useState(false);
  const [resetForm, setResetForm] = useState({
    email: "",
    pin: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [resetError, setResetError] = useState("");
  const [resetSuccess, setResetSuccess] = useState("");
  const [resetBusy, setResetBusy] = useState(false);

  // Post-login fingerprint prompt: shown once, right after a password
  // login, when the account has no passkey yet (server answers
  // hasPasskey: false). The dialog continues the login on close.
  const [showPasskeyPrompt, setShowPasskeyPrompt] = useState(false);

  const submitReset = async () => {
    setResetError("");
    const email = (resetForm.email || "").trim();
    const pin = (resetForm.pin || "").trim();
    if (!email || !pin || !resetForm.newPassword || !resetForm.confirmPassword) {
      setResetError("املأ كل الحقول");
      return;
    }
    if (resetForm.newPassword !== resetForm.confirmPassword) {
      setResetError("كلمتا المرور غير متطابقتين");
      return;
    }
    setResetBusy(true);
    try {
      const res = await api.post("/users/forgot-password", {
        email,
        pin,
        newPassword: resetForm.newPassword,
      });
      if (res.data && res.data.error) {
        setResetError(res.data.error);
        return;
      }
      setShowReset(false);
      setResetForm({ email: "", pin: "", newPassword: "", confirmPassword: "" });
      setResetSuccess("تم تغيير كلمة المرور، سجّل دخولك بالكلمة الجديدة");
    } catch (err) {
      setResetError(
        (err.response && err.response.data && err.response.data.error) ||
          "تعذّر تغيير كلمة المرور، حاول مرة أخرى"
      );
    } finally {
      setResetBusy(false);
    }
  };
  const navigate = useNavigate();
  const baseURL = "/users/login";

  // The normal post-login navigation, unchanged: used both when the
  // account already has a passkey and when the enrollment prompt closes.
  const finishLogin = () => {
    navigate("/add-file");
    window.location.reload();
  };

  const [formValue, setFormValue] = useState({
    email: "",
    password: "",
  });

  const getFormValues = (e) => {
    setFormValue({
      ...formValue,
      [e.target.name]: e.target.value,
    });
    console.log(e.target.value);
  };

  function setAuthToken(token) {
    localStorage.setItem("authToken", token);
  }
  const gologin = (e) => {
    console.log(formValue);
    api
      .post(baseURL, formValue)
      .then((res) => {
        if (res.data.error) {
          console.log(res.data);
          seterrorValue(res.data.error);
        } else {
          setAuthToken(res.data.token);
          console.log(res.data);
          // No passkey on this account yet: offer fingerprint enrollment
          // in a dialog BEFORE navigating (the dialog continues the
          // login when it closes, for any reason). `=== false` on
          // purpose: an older response without the field logs in as
          // before, with no prompt.
          if (res.data.hasPasskey === false) {
            setShowPasskeyPrompt(true);
          } else {
            finishLogin();
          }
        }
      })
      .catch((err) => {
        console.log(err);
      });
  };

  const shopLogin = () => {
    navigate("/shopLogin");
  };

  // Fingerprint (passkey) login — an additional method; password login
  // above is untouched. Requires the email first: the server looks up
  // the account's stored passkeys by email.
  const loginWithPasskey = async () => {
    setPasskeyError("");
    if (!browserSupportsWebAuthn()) {
      setPasskeyError("متصفحك لا يدعم تسجيل الدخول بالبصمة");
      return;
    }
    const email = (formValue.email || "").trim();
    if (!email) {
      setPasskeyError("أدخل البريد الإلكتروني أولًا");
      return;
    }
    setPasskeyBusy(true);
    // Kept outside the try so the SecurityError safety net below can
    // name the correct domain even when the ceremony itself throws.
    let rpId = "";
    try {
      const optRes = await api.post("/users/passkey/login/options", { email });
      rpId = getRpIdFromOptions(optRes.data.options);
      if (rpId && rpId !== window.location.hostname) {
        setPasskeyError(domainMismatchMessage(rpId));
        return;
      }
      const assertion = await startAuthentication({
        optionsJSON: optRes.data.options,
      });
      const verifyRes = await api.post("/users/passkey/login/verify", {
        email,
        assertionResponse: assertion,
        challengeToken: optRes.data.challengeToken,
      });
      if (verifyRes.data.error) {
        setPasskeyError(verifyRes.data.error);
        return;
      }
      setAuthToken(verifyRes.data.token);
      navigate("/add-file");
      window.location.reload();
    } catch (err) {
      if (err && err.name === "NotAllowedError") {
        setPasskeyError("تم إلغاء البصمة — حاول مرة أخرى");
      } else if (err && err.name === "SecurityError" && rpId) {
        setPasskeyError(domainMismatchMessage(rpId));
      } else {
        setPasskeyError(
          (err.response && err.response.data && err.response.data.error) ||
            "تعذّر تسجيل الدخول بالبصمة، حاول مرة أخرى"
        );
      }
    } finally {
      setPasskeyBusy(false);
    }
  };

  useEffect(() => {
    setWebauthnSupported(browserSupportsWebAuthn());
  }, []);
  useEffect(() => {}, [errorValue]);
  return (
    <div class="login-container">
      <div class="row login-row">
        <div class="col-md-6 offset-md-3">
          <div class="card my-2">
            <div class="card-body cardbody-color p-lg-5">
              <div class="text-center">
                <img
                  src="/login.png"
                  class="img-fluid profile-image-pic img-thumbnail rounded-circle my-2"
                  width="200px"
                  alt="profile"
                />
              </div>

              {!showReset ? (
                <>
              {resetSuccess && (
                <div className="text-center mb-3">
                  <span className="text-success">{resetSuccess}</span>
                </div>
              )}
              <div class="mb-3 input-1">
                <input
                  name="email"
                  type="text"
                  class="form-control"
                  id="Username"
                  aria-describedby="emailHelp"
                  placeholder="البريد الإلكتروني"
                  onChange={getFormValues}
                />
              </div>
              <div class="mb-3 input-1">
                <input
                  name="password"
                  type="password"
                  class="form-control"
                  id="password"
                  placeholder="كلمة المرور"
                  onChange={getFormValues}
                />
                <div className="text-center">
                  <span className="text-danger auth-error">{errorValue}</span>
                </div>
              </div>
              <div class="text-center input-1">
                <button onClick={gologin} class="btn btn-color px-5 mb-5 w-100">
                  تسجيل الدخول
                </button>
              </div>
              <div class="text-center input-1">
                <button
                  onClick={loginWithPasskey}
                  disabled={passkeyBusy || !webauthnSupported}
                  class="btn btn-color px-5 mb-3 w-100"
                >
                  <FingerprintIcon size={20} />{" "}
                  {passkeyBusy ? "جارٍ التحقق بالبصمة…" : "دخول بالبصمة"}
                </button>
                {passkeyError && (
                  <div className="text-center">
                    <span className="text-danger auth-error">{passkeyError}</span>
                  </div>
                )}
                {!webauthnSupported && (
                  <div className="text-center">
                    <span className="text-muted">
                      متصفحك لا يدعم تسجيل الدخول بالبصمة
                    </span>
                  </div>
                )}
              </div>
              <div class="text-center input-1">
                <button
                  type="button"
                  class="btn btn-link p-0"
                  onClick={() => {
                    setResetError("");
                    setResetSuccess("");
                    setResetForm((f) => ({
                      ...f,
                      email: formValue.email || f.email,
                    }));
                    setShowReset(true);
                  }}
                >
                  نسيت كلمة المرور؟
                </button>
              </div>
                </>
              ) : (
                <>
              <div class="mb-3 input-1">
                <input
                  name="email"
                  type="text"
                  class="form-control"
                  placeholder="البريد الإلكتروني"
                  value={resetForm.email}
                  onChange={(e) =>
                    setResetForm({ ...resetForm, email: e.target.value })
                  }
                />
              </div>
              <div class="mb-3 input-1">
                <input
                  name="pin"
                  type="text"
                  inputMode="numeric"
                  maxLength="6"
                  class="form-control"
                  placeholder="رقم الاسترداد (6 أرقام)"
                  value={resetForm.pin}
                  onChange={(e) =>
                    setResetForm({
                      ...resetForm,
                      pin: e.target.value.replace(/\D/g, ""),
                    })
                  }
                />
              </div>
              <div class="mb-3 input-1">
                <input
                  name="newPassword"
                  type="password"
                  class="form-control"
                  placeholder="كلمة المرور الجديدة"
                  value={resetForm.newPassword}
                  onChange={(e) =>
                    setResetForm({ ...resetForm, newPassword: e.target.value })
                  }
                />
              </div>
              <div class="mb-3 input-1">
                <input
                  name="confirmPassword"
                  type="password"
                  class="form-control"
                  placeholder="تأكيد كلمة المرور الجديدة"
                  value={resetForm.confirmPassword}
                  onChange={(e) =>
                    setResetForm({
                      ...resetForm,
                      confirmPassword: e.target.value,
                    })
                  }
                />
                <div className="text-center">
                  <span className="text-danger auth-error">{resetError}</span>
                </div>
              </div>
              <div class="text-center input-1">
                <button
                  onClick={submitReset}
                  disabled={resetBusy}
                  class="btn btn-color px-5 mb-3 w-100"
                >
                  {resetBusy ? "جارٍ تغيير كلمة المرور…" : "تغيير كلمة المرور"}
                </button>
              </div>
              <div class="text-center input-1">
                <button
                  type="button"
                  class="btn btn-link p-0"
                  onClick={() => {
                    setShowReset(false);
                    setResetError("");
                  }}
                >
                  رجوع لتسجيل الدخول
                </button>
              </div>
                </>
              )}
              {/* <div className="text-center shopLogin">
                <button onClick={() => shopLogin()}>Login as Seller</button>
              </div> */}
            </div>
          </div>
        </div>
      </div>
      <PasskeyPrompt
        open={showPasskeyPrompt}
        onDone={() => {
          setShowPasskeyPrompt(false);
          finishLogin();
        }}
      />
    </div>
  );
}
