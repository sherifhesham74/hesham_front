import { Navbar, Nav, Container } from "react-bootstrap";
import "../css/Navs.css";
import { Link, NavLink } from "react-router-dom";

import { useState } from "react";
import { useEffect } from "react";
import api from "../api";
import { UserIcon, LogoutIcon } from "./icons";

const Navs = () => {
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
            <NavLink className="nav-link" to="/principles-judgments">
              مبادئ و أحكام
            </NavLink>
            {token && (
              <>
                <NavLink className="nav-link" to="/cassation-memos">
                  مذكرات النقض
                </NavLink>
                <NavLink className="nav-link" to="/add-file">
                  إضافة ملف
                </NavLink>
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
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default Navs;
