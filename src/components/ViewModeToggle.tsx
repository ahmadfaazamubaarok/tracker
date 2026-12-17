"use client";

import React from "react";

export type CrudViewMode = "folder" | "table";

interface ViewModeToggleProps {
  mode: CrudViewMode;
  onChange: (mode: CrudViewMode) => void;
}

/**
 * Tombol pengalih mode tampilan antara grid folder ala Ubuntu dan tabel.
 */
export function ViewModeToggle({ mode, onChange }: ViewModeToggleProps) {
  return (
    <div className="view-toggle" role="group" aria-label="Mode tampilan">
      <button
        type="button"
        className={`view-toggle__btn ${mode === "folder" ? "is-active" : ""}`}
        aria-pressed={mode === "folder"}
        onClick={() => onChange("folder")}
        title="Tampilan Ikon Folder"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
        </svg>
        <span>Folder</span>
      </button>
      <button
        type="button"
        className={`view-toggle__btn ${mode === "table" ? "is-active" : ""}`}
        aria-pressed={mode === "table"}
        onClick={() => onChange("table")}
        title="Tampilan Tabel"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <line x1="8" y1="6" x2="21" y2="6" />
          <line x1="8" y1="12" x2="21" y2="12" />
          <line x1="8" y1="18" x2="21" y2="18" />
          <line x1="3" y1="6" x2="3.01" y2="6" />
          <line x1="3" y1="12" x2="3.01" y2="12" />
          <line x1="3" y1="18" x2="3.01" y2="18" />
        </svg>
        <span>Tabel</span>
      </button>
    </div>
  );
}
