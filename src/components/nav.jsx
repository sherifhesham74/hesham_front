import { Navbar, Nav, Container } from "react-bootstrap";
import "../css/Navs.css";
import { Link, NavLink } from "react-router-dom";

import { useState } from "react";
import { useEffect } from "react";
import { UserIcon, LogoutIcon, FingerprintIcon } from "./icons";
import { registerPasskey } from "../utils/passkey";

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
  // prompt); the private key never leaves the device. The ceremony lives
  // in the shared helper (src/utils/passkey.js) so this button and the
  // post-login prompt cannot drift apart. Note: on mobile this button
  // and its message live inside the collapsed hamburger menu, so the
  // message is only visible while the menu is open — the post-login
  // dialog (PasskeyPrompt) is the main enrollment path.
  async function handleRegisterPasskey() {
    setPasskeyMsg("");
    const result = await registerPasskey(getAuthToken());
    if (result.ok) {
      setPasskeyMsg("تم تسجيل البصمة بنجاح");
    } else {
      setPasskeyMsg(result.error || "تعذّر تسجيل البصمة، حاول مرة أخرى");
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
