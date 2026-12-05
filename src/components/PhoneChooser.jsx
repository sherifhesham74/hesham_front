import React, { useEffect, useState } from "react";
import { PhoneIcon, WhatsAppIcon } from "./icons";

/* ==========================================================================
   PhoneChooser — one shared call/WhatsApp chooser for the firm's number,
   used by the hero phone button and the footer phone line so both behave
   identically. Tapping the trigger opens a small navy/gold dialog (a
   bottom sheet on phones, a centred card on wider screens) with exactly
   two options: "اتصال" (tel:) and "واتساب" (wa.me, new tab).
   The displayed number text is unchanged: +(20) 01000192918.
   ========================================================================== */

const TEL_HREF = "tel:+201000192918";
const WHATSAPP_HREF = "https://wa.me/201000192918";
const DISPLAY_NUMBER = "+(20) 01000192918";

export default function PhoneChooser({ className, children }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open ]);

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
      >
        {children}
      </button>
      {open && (
        <div
          className="phone-chooser__overlay"
          role="presentation"
          onClick={() => setOpen(false)}
        >
          <div
            className="phone-chooser__dialog"
            role="dialog"
            aria-modal="true"
            aria-label="التواصل مع مكتب هشام سلطان"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="phone-chooser__header">
              <span className="phone-chooser__title">تواصل معنا</span>
              <button
                type="button"
                className="phone-chooser__close"
                aria-label="إغلاق"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>
            <p className="phone-chooser__number" dir="ltr">
              {DISPLAY_NUMBER}
            </p>
            <a className="phone-chooser__option" href={TEL_HREF}>
              <span className="phone-chooser__icon phone-chooser__icon--call">
                <PhoneIcon size={22} />
              </span>
              <span className="phone-chooser__texts">
                <span className="phone-chooser__label">اتصال</span>
                <span className="phone-chooser__hint">اتصال هاتفي مباشر</span>
              </span>
            </a>
            <a
              className="phone-chooser__option"
              href={WHATSAPP_HREF}
              target="_blank"
              rel="noreferrer"
            >
              <span className="phone-chooser__icon phone-chooser__icon--whatsapp">
                <WhatsAppIcon size={22} />
              </span>
              <span className="phone-chooser__texts">
                <span className="phone-chooser__label">واتساب</span>
                <span className="phone-chooser__hint">إرسال رسالة واتساب</span>
              </span>
            </a>
            <button
              type="button"
              className="phone-chooser__cancel"
              onClick={() => setOpen(false)}
            >
              إلغاء
            </button>
          </div>
        </div>
      )}
    </>
  );
}
