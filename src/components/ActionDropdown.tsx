"use client";

import React, { useEffect, useRef, useState } from "react";

interface ActionDropdownProps {
  onEdit: () => void;
  onDelete: () => void;
}

export function ActionDropdown({ onEdit, onDelete }: ActionDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  return (
    <div className={`dropdown ${open ? "show" : ""}`} ref={ref}>
      <button
        type="button"
        className="btn btn-outline-secondary btn-xs dropdown-toggle"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
      >
        Aksi
      </button>
      <div className={`dropdown-menu dropdown-menu-right ${open ? "show" : ""}`}>
        <button
          type="button"
          className="dropdown-item"
          onClick={() => {
            setOpen(false);
            onEdit();
          }}
        >
          Edit
        </button>
        <button
          type="button"
          className="dropdown-item text-danger"
          onClick={() => {
            setOpen(false);
            onDelete();
          }}
        >
          Hapus
        </button>
      </div>
    </div>
  );
}
