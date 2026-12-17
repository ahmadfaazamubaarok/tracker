"use client";

import React from "react";

export type CrudViewMode = "folder" | "table";

interface ViewModeToggleProps {
  mode: CrudViewMode;
  onChange: (mode: CrudViewMode) => void;
}

/**
 * Tombol ikon tunggal untuk mengganti mode tampilan (Folder <-> Tabel),
 * berukuran sama dengan tombol filter di halaman Board.
 */
export function ViewModeToggle({ mode, onChange }: ViewModeToggleProps) {
  const isFolder = mode === "folder";

  return (
    <button
      type="button"
      className="btn btn-outline-secondary btn-board-filter"
      aria-label={
        isFolder
          ? "Mode folder aktif — klik untuk ganti ke tabel"
          : "Mode tabel aktif — klik untuk ganti ke folder"
      }
      title={
        isFolder
          ? "Mode Folder (klik untuk tampilan Tabel)"
          : "Mode Tabel (klik untuk tampilan Folder)"
      }
      onClick={() => onChange(isFolder ? "table" : "folder")}
    >
      {isFolder ? (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
        </svg>
      ) : (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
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
      )}
    </button>
  );
}
