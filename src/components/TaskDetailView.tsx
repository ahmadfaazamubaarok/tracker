"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Sortable from "sortablejs";
import { useToast } from "@/components/ToastProvider";
import { useConfirm } from "@/components/ConfirmProvider";
import { formatTanggal } from "@/lib/format";
import type { ProgressCard, ProgressStatus, SubProgress } from "@/types/tracker";

interface TaskDetailViewProps {
  progress: ProgressCard;
  onBack: () => void;
  onEditTask: (progress: ProgressCard) => void;
  onChanged: () => void;
}

const SUB_COLUMNS: { key: ProgressStatus; label: string }[] = [
  { key: "pending", label: "Inbox" },
  { key: "wip", label: "Progress" },
  { key: "done", label: "Done" },
];

export function TaskDetailView({
  progress,
  onBack,
  onEditTask,
  onChanged,
}: TaskDetailViewProps) {
  const toast = useToast();
  const confirm = useConfirm();

  const [notes, setNotes] = useState(progress.notes || "");
  const [savingNotes, setSavingNotes] = useState(false);

  const [subName, setSubName] = useState("");
  const [addingSub, setAddingSub] = useState(false);
  const [subtasks, setSubtasks] = useState<Record<ProgressStatus, SubProgress[]>>({
    pending: [],
    wip: [],
    done: [],
  });
  const [mobileSubStatus, setMobileSubStatus] = useState<ProgressStatus>("pending");

  const colRefs = useRef<Record<ProgressStatus, HTMLDivElement | null>>({
    pending: null,
    wip: null,
    done: null,
  });

  useEffect(() => {
    setNotes(progress.notes || "");
  }, [progress.id, progress.notes]);

  const loadSubtasks = useCallback(async () => {
    try {
      const res = await fetch(`/api/subtasks?id_progress=${progress.id}`);
      const json = await res.json();
      if (json.status === "sukses" && json.data) {
        setSubtasks(json.data);
      }
    } catch {
      toast.error("Gagal memuat sub tugas", "Gagal");
    }
  }, [progress.id, toast]);

  useEffect(() => {
    loadSubtasks();
  }, [loadSubtasks]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Only go back if no modal is open
        if (!document.querySelector(".modal.show")) {
          onBack();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onBack]);

  // Initialize SortableJS on desktop subtask columns
  useEffect(() => {
    const instances: Sortable[] = [];
    const statuses: ProgressStatus[] = ["pending", "wip", "done"];

    for (const status of statuses) {
      const el = colRefs.current[status];
      if (!el) continue;

      const s = Sortable.create(el, {
        group: "subtasks",
        animation: 150,
        draggable: ".subcard",
        ghostClass: "kcard--ghost",
        onEnd: async (evt) => {
          const targetCol = evt.to as HTMLElement;
          const targetStatus = (targetCol.dataset.subColumn || status) as ProgressStatus;
          const order = Array.from(
            targetCol.querySelectorAll<HTMLElement>(".subcard")
          )
            .map((node) => parseInt(node.dataset.id || "0", 10))
            .filter((n) => n > 0);

          // Revert SortableJS DOM mutation so React can reconcile cleanly
          const { item, from, to, oldIndex, newIndex } = evt;
          if (to !== from || newIndex !== oldIndex) {
            item.remove();
            const refNode =
              oldIndex !== undefined && oldIndex < from.children.length
                ? from.children[oldIndex]
                : null;
            from.insertBefore(item, refNode);
          }

          try {
            const res = await fetch("/api/subtasks/reorder", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: targetStatus, order }),
            });
            const json = await res.json();
            if (!res.ok || json.status !== "sukses") {
              toast.error(json.pesan || "Gagal menyimpan posisi. Coba lagi.", "Gagal");
              loadSubtasks();
            } else {
              loadSubtasks();
              onChanged();
            }
          } catch {
            toast.error("Gagal menyimpan posisi. Coba lagi.", "Gagal");
            loadSubtasks();
          }
        },
      });
      instances.push(s);
    }

    return () => {
      instances.forEach((inst) => inst.destroy());
    };
  }, [loadSubtasks, onChanged, toast]);

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      const res = await fetch("/api/progresses/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: progress.id, notes }),
      });
      const json = await res.json();
      if (res.ok && json.status === "sukses") {
        toast.success(json.pesan, "Sukses");
        onChanged();
      } else {
        toast.error(json.pesan || "Gagal menyimpan catatan", "Gagal");
      }
    } catch {
      toast.error("Terjadi error di server", "Gagal");
    } finally {
      setSavingNotes(false);
    }
  };

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim()) return;
    setAddingSub(true);
    try {
      const res = await fetch("/api/subtasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_progress: progress.id, name: subName }),
      });
      const json = await res.json();
      if (res.ok && json.status === "sukses") {
        setSubName("");
        await loadSubtasks();
        onChanged();
      } else {
        toast.error(json.pesan || "Gagal menambahkan sub tugas", "Gagal");
      }
    } catch {
      toast.error("Terjadi error di server", "Gagal");
    } finally {
      setAddingSub(false);
    }
  };

  const handleDeleteSubtask = async (id: number) => {
    const ok = await confirm("Apakah Anda yakin ingin menghapus sub tugas ini?");
    if (!ok) return;
    try {
      const res = await fetch("/api/subtasks", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const json = await res.json();
      if (res.ok && json.status === "sukses") {
        toast.success(json.pesan, "Sukses");
        await loadSubtasks();
        onChanged();
      } else {
        toast.error(json.pesan || "Gagal menghapus sub tugas", "Gagal");
      }
    } catch {
      toast.error("Terjadi error di server", "Gagal");
    }
  };

  const handleMoveSubtaskMobile = async (
    item: SubProgress,
    nextStatus: ProgressStatus
  ) => {
    const nextList = [
      ...subtasks[nextStatus].filter((s) => s.id !== item.id),
      item,
    ];
    const order = nextList.map((s) => s.id);
    try {
      const res = await fetch("/api/subtasks/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, order }),
      });
      const json = await res.json();
      if (res.ok && json.status === "sukses") {
        await loadSubtasks();
        onChanged();
      } else {
        toast.error(json.pesan || "Gagal memindahkan sub tugas", "Gagal");
      }
    } catch {
      toast.error("Terjadi error di server", "Gagal");
    }
  };

  const deadlineText = `${formatTanggal(progress.deadline)}${
    progress.terlambat ? " · Terlambat" : ""
  }`;

  return (
    <div className="task-detail" data-progress={progress.id}>
      {/* DESKTOP DETAIL */}
      <div className="d-none d-md-block">
        <div className="page-head">
          <div className="d-flex align-items-center" style={{ gap: "12px" }}>
            <h3 className="page-head__title mb-0">{progress.name}</h3>
          </div>
          <div className="d-flex" style={{ gap: "8px" }}>
            <button
              type="button"
              className="btn btn-outline-secondary btn-detail-back"
              onClick={onBack}
            >
              &larr; Kembali
            </button>
            <button
              type="button"
              className="btn btn-primary btn-progress-edit"
              onClick={() => onEditTask(progress)}
            >
              Edit Tugas
            </button>
          </div>
        </div>

        <div className="task-detail__meta">
          <span className="dot-label">
            <span
              className="dot"
              style={{ backgroundColor: progress.project_color }}
            />
            {progress.project_name} · {progress.group_name}
          </span>
          <span className={`chip chip--${progress.priority}`}>
            {progress.priority_label}
          </span>
          <span
            className={`task-detail__deadline ${
              progress.terlambat ? "task-detail__deadline--overdue" : ""
            }`}
          >
            Deadline {deadlineText}
          </span>
        </div>

        {progress.description && progress.description.trim() !== "" && (
          <p className="task-detail__desc">{progress.description}</p>
        )}

        <div className="task-notes">
          <label htmlFor="task-notes-input">Catatan</label>
          <textarea
            id="task-notes-input"
            name="notes"
            className="form-control"
            placeholder="Tulis catatan untuk tugas ini..."
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div className="d-flex justify-content-start" style={{ marginTop: "8px" }}>
            <button
              type="button"
              className="btn btn-outline-secondary btn-xs btn-notes-save"
              disabled={savingNotes}
              onClick={handleSaveNotes}
            >
              {savingNotes ? "Menyimpan..." : "Simpan Catatan"}
            </button>
          </div>
        </div>

        <h5 className="section-title">Sub Tugas</h5>
        <form id="form-subtask-add" className="subtask-add" onSubmit={handleAddSubtask}>
          <input
            type="text"
            name="name"
            className="form-control"
            maxLength={150}
            placeholder="Tambah sub tugas baru..."
            required
            value={subName}
            onChange={(e) => setSubName(e.target.value)}
          />
          <button
            type="submit"
            className="btn btn-outline-secondary btn-subtask-add"
            disabled={addingSub}
          >
            Tambah
          </button>
        </form>

        <div className="kanban subtask-board">
          {SUB_COLUMNS.map((col) => {
            const list = subtasks[col.key] || [];
            return (
              <div className="kanban__col" key={col.key}>
                <div className="kanban__head">
                  <h5 className="kanban__label">{col.label}</h5>
                  <span className="kanban__count" data-sub-count={col.key}>
                    {list.length}
                  </span>
                </div>
                <div
                  className="kanban__cards"
                  data-sub-column={col.key}
                  ref={(el) => {
                    colRefs.current[col.key] = el;
                  }}
                >
                  {list.length === 0 ? (
                    <div className="kanban__empty">Belum ada sub tugas</div>
                  ) : (
                    list.map((s) => (
                      <div className="kcard subcard" data-id={s.id} key={s.id}>
                        <div className="subcard__name">{s.name}</div>
                        <button
                          type="button"
                          className="kcard__delete btn-subtask-delete"
                          aria-label="Hapus sub tugas"
                          onClick={() => handleDeleteSubtask(s.id)}
                        >
                          &times;
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MOBILE DETAIL */}
      <div className="d-md-none mobile-detail-layout">
        <div className="mobile-detail__topbar">
          <button
            type="button"
            className="btn btn-detail-back mobile-detail__back-btn"
            aria-label="Kembali ke Board"
            onClick={onBack}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            <span>Kembali</span>
          </button>
          <button
            type="button"
            className="btn btn-progress-edit mobile-detail__edit-btn"
            aria-label="Edit Tugas"
            onClick={() => onEditTask(progress)}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
            <span>Edit</span>
          </button>
        </div>

        <div className="mobile-detail__card">
          <h3 className="task-detail__mobile-title">{progress.name}</h3>
          <div className="task-detail__meta mb-0">
            <span className="dot-label">
              <span
                className="dot"
                style={{ backgroundColor: progress.project_color }}
              />
              {progress.project_name} · {progress.group_name}
            </span>
            <span className={`chip chip--${progress.priority}`}>
              {progress.priority_label}
            </span>
            <span
              className={`task-detail__deadline ${
                progress.terlambat ? "task-detail__deadline--overdue" : ""
              }`}
            >
              Deadline {deadlineText}
            </span>
          </div>

          {progress.description && progress.description.trim() !== "" && (
            <div className="task-detail__mobile-desc mt-2">
              <div className="task-detail__mobile-desc-label">Deskripsi</div>
              <div className="task-detail__mobile-desc-text">
                {progress.description}
              </div>
            </div>
          )}

          <div className="task-notes-collapsible mt-2">
            <div className="task-detail__mobile-desc-label">Catatan Tugas</div>
            <textarea
              id="task-notes-input-mobile"
              className="form-control"
              rows={2}
              placeholder="Tulis catatan untuk tugas ini..."
              maxLength={2000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <div className="d-flex justify-content-end mt-2">
              <button
                type="button"
                className="btn btn-xs btn-outline-secondary btn-notes-save"
                style={{ borderRadius: "9999px", fontWeight: 600, padding: "4px 14px" }}
                disabled={savingNotes}
                onClick={handleSaveNotes}
              >
                {savingNotes ? "Menyimpan..." : "Simpan Catatan"}
              </button>
            </div>
          </div>
        </div>

        <form className="subtask-add mt-3" onSubmit={handleAddSubtask}>
          <input
            type="text"
            className="form-control"
            maxLength={150}
            placeholder="Tambah sub tugas baru..."
            required
            value={subName}
            onChange={(e) => setSubName(e.target.value)}
          />
          <button
            type="submit"
            className="btn btn-outline-secondary btn-subtask-add"
            disabled={addingSub}
          >
            Tambah
          </button>
        </form>

        <div className="mstatus-cards mt-2">
          {SUB_COLUMNS.map((col) => (
            <div
              key={col.key}
              className={`mstatus-card ${
                mobileSubStatus === col.key ? "is-active" : ""
              }`}
              onClick={() => setMobileSubStatus(col.key)}
            >
              <span className="mstatus-card__label">
                {col.label} ({(subtasks[col.key] || []).length})
              </span>
            </div>
          ))}
        </div>

        <div className="mpanel mt-2">
          <div className="mpanel__head">
            <h4 className="mpanel__title">
              {SUB_COLUMNS.find((c) => c.key === mobileSubStatus)?.label}
            </h4>
            <span className="mpanel__count">
              {(subtasks[mobileSubStatus] || []).length}
            </span>
          </div>
          <div className="mpanel__list">
            {(subtasks[mobileSubStatus] || []).length === 0 ? (
              <div className="kanban__empty">Belum ada sub tugas</div>
            ) : (
              (subtasks[mobileSubStatus] || []).map((s) => (
                <div
                  key={s.id}
                  className="kcard subcard d-flex justify-content-between align-items-center"
                >
                  <div className="subcard__name">{s.name}</div>
                  <div className="d-flex align-items-center" style={{ gap: "6px" }}>
                    {mobileSubStatus !== "done" && (
                      <button
                        type="button"
                        className="btn btn-soft btn-xs"
                        onClick={() =>
                          handleMoveSubtaskMobile(
                            s,
                            mobileSubStatus === "pending" ? "wip" : "done"
                          )
                        }
                      >
                        &rarr;
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-xs"
                      onClick={() => handleDeleteSubtask(s.id)}
                    >
                      &times;
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
