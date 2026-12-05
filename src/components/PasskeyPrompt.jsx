import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FingerprintIcon } from "./icons";
import { registerPasskey, isWebAuthnSupported } from "../utils/passkey";
import "../css/PasskeyPrompt.css";

/**
 * Post-login fingerprint enrollment prompt (styled, in-app — never
 * window.confirm()).
 *
 * Shown once, right after a successful PASSWORD login, when the account
 * has no passkey yet (the server answers `hasPasskey: false` on login).
 * Asks "هل تريد تسجيل بصمة؟" and, on "نعم", runs the enrollment for the
 * account that just logged in, with visible status text at every step.
 *
 * Props:
 *   open   — show the dialog when true
 *   onDone — called when the dialog closes for ANY reason (enrolled,
 *            "لاحقًا", cancelled, unsupported browser, error dismissed);
 *            the caller continues the normal post-login navigation there.
 *            The dialog itself never navigates.
 *
 * Closes on: the "لاحقًا" button, a click on the backdrop, and the Escape
 * key — except while the system fingerprint prompt is open (step
 * "working"), when dismissing would abandon a ceremony in progress.
 * On success it auto-continues after a short pause (and offers a
 * "متابعة" button for the impatient).
 */
export default function PasskeyPrompt({ open, onDone }) {
  // ask | working | success | error | unsupported
  const [step, setStep] = useState("ask");
  const [error, setError] = useState("");
  const doneRef = useRef(false);
  const primaryRef = useRef(null);

  // Reset to the question every time the dialog opens.
  useEffect(() => {
    if (open) {
      setStep("ask");
      setError("");
      doneRef.current = false;
    }
  }, [open]);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  };

  // Escape closes the dialog (same as "later"), except while the system
  // fingerprint prompt is open.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && step !== "working") finish();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, step]);

  // Focus the primary button when the question shows.
  useEffect(() => {
    if (open && step === "ask" && primaryRef.current) {
      primaryRef.current.focus();
    }
  }, [open, step]);

  // Auto-continue shortly after a successful enrollment.
  useEffect(() => {
    if (!open || step !== "success") return;
    const t = setTimeout(finish, 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, step]);

  if (!open) return null;

  const startEnrollment = async () => {
    if (!isWebAuthnSupported()) {
      setStep("unsupported");
      return;
    }
    setStep("working");
    const token = localStorage.getItem("authToken");
    const result = await registerPasskey(token);
    if (result.ok) {
      setStep("success");
    } else if (result.unsupported) {
      setStep("unsupported");
    } else {
      setError(result.error || "تعذّر تسجيل البصمة، حاول مرة أخرى");
      setStep("error");
    }
  };

  const title =
    step === "success"
      ? "تم تسجيل البصمة بنجاح"
      : step === "error"
        ? "تعذّر تسجيل البصمة"
        : "تسجيل بصمة؟";

  return createPortal(
    <div
      className="passkey-prompt__overlay"
      onClick={step === "working" ? undefined : finish}
      dir="rtl"
    >
      <div
        className="passkey-prompt"
        role="dialog"
        aria-modal="true"
        aria-label="تسجيل بصمة"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={
            "passkey-prompt__icon" +
            (step === "working" ? " passkey-prompt__icon--working" : "")
          }
          aria-hidden="true"
        >
          <FingerprintIcon size={26} />
        </div>
        <h3 className="passkey-prompt__title">{title}</h3>
        {step === "ask" && (
          <>
            <p className="passkey-prompt__message">
              هل تريد تسجيل بصمة هذا الجهاز للدخول بها بدل كلمة المرور؟
            </p>
            <p className="passkey-prompt__note">
              البصمة تُحفظ على جهازك فقط، وكلمة المرور تبقى كما هي.
            </p>
            <div className="passkey-prompt__actions">
              <button
                type="button"
                className="passkey-prompt__primary"
                ref={primaryRef}
                onClick={startEnrollment}
              >
                نعم، سجّل بصمتي
              </button>
              <button
                type="button"
                className="passkey-prompt__secondary"
                onClick={finish}
              >
                لاحقًا
              </button>
            </div>
          </>
        )}
        {step === "working" && (
          <>
            <p className="passkey-prompt__message">
              جارٍ فتح مستشعر البصمة…
            </p>
            <p className="passkey-prompt__note">
              أكّد ببصمتك في النافذة التي ستظهر على جهازك.
            </p>
          </>
        )}
        {step === "success" && (
          <>
            <p className="passkey-prompt__message">
              يمكنك الآن الدخول بالبصمة من صفحة تسجيل الدخول.
            </p>
            <div className="passkey-prompt__actions">
              <button
                type="button"
                className="passkey-prompt__primary"
                onClick={finish}
              >
                متابعة
              </button>
            </div>
          </>
        )}
        {step === "error" && (
          <>
            <p className="passkey-prompt__message">{error}</p>
            <div className="passkey-prompt__actions">
              <button
                type="button"
                className="passkey-prompt__primary"
                onClick={startEnrollment}
              >
                إعادة المحاولة
              </button>
              <button
                type="button"
                className="passkey-prompt__secondary"
                onClick={finish}
              >
                لاحقًا
              </button>
            </div>
          </>
        )}
        {step === "unsupported" && (
          <>
            <p className="passkey-prompt__message">
              متصفح هذا الجهاز لا يدعم تسجيل البصمة — افتح الموقع من متصفح
              Chrome
            </p>
            <p className="passkey-prompt__note">
              يمكنك تسجيل البصمة لاحقًا من أي متصفح يدعمها.
            </p>
            <div className="passkey-prompt__actions">
              <button
                type="button"
                className="passkey-prompt__secondary"
                onClick={finish}
              >
                لاحقًا
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
