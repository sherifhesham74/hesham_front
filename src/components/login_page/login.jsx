import api from "../../api";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { startAuthentication, browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { FingerprintIcon } from "../icons";
import "../../css/login_page/login.css";

export default function Login() {
  const [errorValue, seterrorValue] = useState("");
  const [passkeyError, setPasskeyError] = useState("");
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [webauthnSupported, setWebauthnSupported] = useState(true);
  const navigate = useNavigate();
  const baseURL = "/users/login";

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
          navigate("/add-file");
          window.location.reload();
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
    try {
      const optRes = await api.post("/users/passkey/login/options", { email });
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
              {/* <div className="text-center shopLogin">
                <button onClick={() => shopLogin()}>Login as Seller</button>
              </div> */}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
