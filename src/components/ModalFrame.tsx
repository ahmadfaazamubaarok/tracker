"use client";

import React, { useEffect } from "react";

interface ModalFrameProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function ModalFrame({ open, title, onClose, children }: ModalFrameProps) {
  useEffect(() => {
    if (!open) return;
    document.body.classList.add("modal-open");
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.classList.remove("modal-open");
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div className="modal-backdrop fade show" />
      <div
        id="modal_frame"
        className="modal fade show"
        tabIndex={-1}
        role="dialog"
        style={{ display: "block", overflowX: "hidden", overflowY: "auto" }}
        onClick={onClose}
      >
        <div
          className="modal-dialog modal-dialog-centered"
          role="document"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">{title}</h5>
              <button
                type="button"
                className="close"
                aria-label="Close"
                onClick={onClose}
              >
                <span>&times;</span>
              </button>
            </div>
            <div className="modal_dinamis">
              <div className="modal-body">{children}</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
