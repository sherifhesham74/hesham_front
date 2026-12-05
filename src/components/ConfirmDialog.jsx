import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import "../css/ConfirmDialog.css";
import { TrashIcon } from "./icons";

/**
 * Shared delete-confirmation dialog (styled, in-app — never window.confirm()).
 *
 * Props:
 *   open       — show the dialog when true
 *   itemLabel  — display name of the row being deleted (optional); when
 *                given, the question names it, otherwise it stays generic
 *   onConfirm  — runs the existing delete logic, then closes the dialog
 *   onCancel   — closes the dialog without deleting anything
 *
 * Closes on: the "إلغاء" button, a click on the backdrop, and the Escape key.
 * Focus lands on "إلغاء" when the dialog opens, so the safe action is the
 * default for keyboard users.
 */
export default function ConfirmDialog({ open, itemLabel, onConfirm, onCancel }) {
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKeyDown);
    if (cancelRef.current) cancelRef.current.focus();
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  const message = itemLabel
    ? `هل تريد بالفعل حذف «${itemLabel}»؟`
    : "هل تريد بالفعل الحذف؟";

  return createPortal(
    <div className="confirm-dialog__overlay" onClick={onCancel} dir="rtl">
      <div
        className="confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="تأكيد الحذف"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="confirm-dialog__icon" aria-hidden="true">
          <TrashIcon size={26} />
        </div>
        <h3 className="confirm-dialog__title">تأكيد الحذف</h3>
        <p className="confirm-dialog__message">{message}</p>
        <p className="confirm-dialog__note">لا يمكن التراجع عن هذا الإجراء بعد الحذف.</p>
        <div className="confirm-dialog__actions">
          <button
            type="button"
            className="confirm-dialog__confirm"
            onClick={onConfirm}
          >
            حذف
          </button>
          <button
            type="button"
            className="confirm-dialog__cancel"
            ref={cancelRef}
            onClick={onCancel}
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
