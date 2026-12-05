import { Navbar, Nav, Container } from "react-bootstrap";
import "../css/Navs.css";
import { Link, NavLink } from "react-router-dom";

import { useState } from "react";
import { useEffect } from "react";
import api from "../api";
import { startRegistration } from "@simplewebauthn/browser";
import { UserIcon, LogoutIcon, FingerprintIcon } from "./icons";

const Navs = () => {
  const [passkeyMsg, setPasskeyMsg] = useState("");
  function getAuthToken() {
    return localStorage.getItem("authToken");
  }
  const token = getAuthToken();
  function removeAuthToken() {
    localStorage.removeItem("authToken");
  }
  function handleClick() {
    removeAuthToken();
    window.location.reload();
  }

  // Enroll this device's fingerprint as a passkey for the logged-in
  // account. Runs the phone's platform authenticator (fingerprint
  // prompt); the private key never leaves the device.
  async function handleRegisterPasskey() {
    setPasskeyMsg("");
    try {
      const authToken = getAuthToken();
      const headers = { Authorization: `Bearer ${authToken}` };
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
        setPasskeyMsg("تم تسجيل البصمة بنجاح");
      } else {
        setPasskeyMsg(
          (verifyRes.data && verifyRes.data.error) || "تعذّر تسجيل البصمة"
        );
      }
    } catch (err) {
      if (err && err.name === "NotAllowedError") {
        setPasskeyMsg("تم إلغاء تسجيل البصمة");
      } else {
        setPasskeyMsg(
          (err.response && err.response.data && err.response.data.error) ||
            "تعذّر تسجيل البصمة، حاول مرة أخرى"
        );
      }
    }
    setTimeout(() => setPasskeyMsg(""), 6000);
  }

  return (
    <Navbar bg="light" expand="lg" sticky="top" className="site-nav">
      <Container>
        <Navbar.Brand href="/" className="logoo">
          <img
            src="/logoo.png"
            alt="ميزان العدالة"
            className="site-nav__logo"
          />
          <span className="name p-2 logo-name">
            هشام سلطان{" "}
            <span className="logo-name__suffix">| المحامي بالنقض</span>
          </span>
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="ms-auto">
            <NavLink className="nav-link" to="/">
              الرئيسية
            </NavLink>
            <NavLink className="nav-link" to="/legislations">
              تشريعات
            </NavLink>
            {token && (
              <>
                <NavLink className="nav-link" to="/cassation-memos">
                  مذكرات النقض
                </NavLink>
                <NavLink className="nav-link" to="/add-file">
                  إضافة ملف
                </NavLink>
                <button
                  type="button"
                  className="nav-link nav-passkey"
                  onClick={handleRegisterPasskey}
                >
                  <FingerprintIcon size={20} /> تسجيل بصمة
                </button>
              </>
            )}
          </Nav>
          <Nav>
            {!token && (
              <NavLink id="lastnav" to="/login" aria-label="تسجيل الدخول">
                <UserIcon size={22} />
              </NavLink>
            )}
          </Nav>
          {token && (
            <NavLink
              onClick={handleClick}
              className="nav-link nav-signout"
              to="/"
            >
              <LogoutIcon size={20} /> خروج
            </NavLink>
          )}
          {passkeyMsg && (
            <span className="nav-link nav-passkey-msg">{passkeyMsg}</span>
          )}
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default Navs;
