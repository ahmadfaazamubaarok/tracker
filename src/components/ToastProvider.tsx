"use client";

import React, { createContext, useCallback, useContext, useState } from "react";

interface ToastItem {
  id: number;
  type: "success" | "error";
  title: string;
  message: string;
}

interface ToastContextValue {
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let nextId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const remove = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (type: "success" | "error", message: string, title?: string) => {
      const id = nextId++;
      setToasts((prev) => [
        ...prev,
        {
          id,
          type,
          title: title ?? (type === "success" ? "Sukses" : "Gagal"),
          message,
        },
      ]);
      setTimeout(() => {
        remove(id);
      }, 3500);
    },
    [remove]
  );

  const success = useCallback(
    (message: string, title = "Sukses") => push("success", message, title),
    [push]
  );

  const error = useCallback(
    (message: string, title = "Gagal") => push("error", message, title),
    [push]
  );

  return (
    <ToastContext.Provider value={{ success, error }}>
      {children}
      {toasts.length > 0 && (
        <div id="toast-container" className="toast-bottom-left" aria-live="polite">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`toast toast-${t.type}`}
              style={{ display: "block" }}
              onClick={() => remove(t.id)}
            >
              <button
                type="button"
                className="toast-close-button"
                role="button"
                onClick={(e) => {
                  e.stopPropagation();
                  remove(t.id);
                }}
              >
                ×
              </button>
              <div className="toast-title">{t.title}</div>
              <div className="toast-message">{t.message}</div>
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}
