"use client";

import React, { createContext, useCallback, useContext, useState } from "react";

interface ConfirmState {
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  resolve: (result: boolean) => void;
}

type ConfirmFn = (
  message: string,
  options?: { confirmLabel?: string; cancelLabel?: string }
) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ConfirmState | null>(null);

  const confirm = useCallback<ConfirmFn>((message, options) => {
    return new Promise<boolean>((resolve) => {
      setState({
        message,
        confirmLabel: options?.confirmLabel ?? "Hapus",
        cancelLabel: options?.cancelLabel ?? "Batal",
        resolve,
      });
    });
  }, []);

  const handleClose = (result: boolean) => {
    if (state) {
      state.resolve(result);
      setState(null);
    }
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state && (
        <>
          <div className="modal-backdrop fade show" />
          <div
            className="bootbox modal fade show"
            tabIndex={-1}
            role="dialog"
            style={{ display: "block" }}
            onClick={() => handleClose(false)}
          >
            <div
              className="modal-dialog modal-dialog-centered"
              role="document"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-content">
                <div className="modal-body">
                  <button
                    type="button"
                    className="bootbox-close-button close"
                    aria-label="Close"
                    onClick={() => handleClose(false)}
                  >
                    ×
                  </button>
                  <div className="bootbox-body">{state.message}</div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => handleClose(false)}
                  >
                    {state.cancelLabel}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    autoFocus
                    onClick={() => handleClose(true)}
                  >
                    {state.confirmLabel}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error("useConfirm must be used within ConfirmProvider");
  }
  return ctx;
}
