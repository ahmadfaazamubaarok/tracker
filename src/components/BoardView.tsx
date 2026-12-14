"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Sortable from "sortablejs";
import { AppShell } from "@/components/AppShell";
import { ModalFrame } from "@/components/ModalFrame";
import { TaskDetailView } from "@/components/TaskDetailView";
import { useToast } from "@/components/ToastProvider";
import { useConfirm } from "@/components/ConfirmProvider";
import { useAuthUser } from "@/lib/useAuthUser";
import { defaultDeadlinePlus7, formatTanggal } from "@/lib/format";
import type {
  Priority,
  ProgressCard,
  ProgressStatus,
  ProjectGroup,
} from "@/types/tracker";

interface ProjectOption {
  id: number;
  group_id: number;
  name: string;
  color: string;
  group_name: string;
}

interface BoardFilter {
  id_group: number;
  id_project: number;
}

const FILTER_STORAGE_KEY = "tracker_board_filter";

const COLUMNS: { key: ProgressStatus; label: string }[] = [
  { key: "pending", label: "Inbox" },
  { key: "wip", label: "Progress" },
  { key: "done", label: "Done" },
];

const STATUS_TRANSLATE: Record<ProgressStatus, string> = {
  pending: "0%",
  wip: "-33.333333%",
  done: "-66.666666%",
};

function readStoredFilter(): BoardFilter {
  if (typeof window === "undefined") return { id_group: 0, id_project: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem(FILTER_STORAGE_KEY) || "{}");
    return {
      id_group: parseInt(String(raw.id_group || 0), 10) || 0,
      id_project: parseInt(String(raw.id_project || 0), 10) || 0,
    };
  } catch {
    return { id_group: 0, id_project: 0 };
  }
}

export function BoardView() {
  const { userEmail, isAdmin } = useAuthUser();
  const toast = useToast();
  const confirm = useConfirm();

  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"empty_group" | "empty_project" | "board">(
    "board"
  );
  const [boardData, setBoardData] = useState<
    Record<ProgressStatus, ProgressCard[]>
  >({
    pending: [],
    wip: [],
    done: [],
  });
  const [groups, setGroups] = useState<ProjectGroup[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);

  const [filter, setFilter] = useState<BoardFilter>({
    id_group: 0,
    id_project: 0,
  });
  const [filterInitialized, setFilterInitialized] = useState(false);

  // Mobile state
  const [mobileStatus, setMobileStatus] = useState<ProgressStatus>("wip");
  const [openMobileActionsId, setOpenMobileActionsId] = useState<number | null>(
    null
  );

  // Detail page-swap state
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);

  // Hover preview state
  const [previewCard, setPreviewCard] = useState<{
    card: ProgressCard;
    top: number;
    left: number;
  } | null>(null);
  const previewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Modals
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskModalMode, setTaskModalMode] = useState<"add" | "edit">("add");
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [formName, setFormName] = useState("");
  const [formProjectId, setFormProjectId] = useState("");
  const [formDeadline, setFormDeadline] = useState(defaultDeadlinePlus7());
  const [formDescription, setFormDescription] = useState("");
  const [formPriority, setFormPriority] = useState<Priority>("medium");
  const [submittingTask, setSubmittingTask] = useState(false);

  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [draftGroup, setDraftGroup] = useState(0);
  const [draftProject, setDraftProject] = useState(0);

  const colRefs = useRef<Record<ProgressStatus, HTMLDivElement | null>>({
    pending: null,
    wip: null,
    done: null,
  });

  useEffect(() => {
    setFilter(readStoredFilter());
    setFilterInitialized(true);
  }, []);

  const fetchBoard = useCallback(
    async (activeFilter: BoardFilter) => {
      try {
        const params = new URLSearchParams();
        if (activeFilter.id_group > 0) {
          params.set("id_group", String(activeFilter.id_group));
        }
        if (activeFilter.id_project > 0) {
          params.set("id_project", String(activeFilter.id_project));
        }
        const qs = params.toString();
        const res = await fetch(`/api/progresses${qs ? `?${qs}` : ""}`);
        const json = await res.json();

        if (json.status === "sukses") {
          const meta = json.meta || {};
          if ((meta.groupCount ?? 0) === 0) {
            setMode("empty_group");
          } else if ((meta.projectCount ?? 0) === 0) {
            setMode("empty_project");
          } else {
            setMode("board");
          }
          setGroups(meta.groups || []);
          setProjects(meta.projects || []);
          setBoardData(
            json.data || {
              pending: [],
              wip: [],
              done: [],
            }
          );
        }
      } catch {
        toast.error("Gagal memuat board");
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    if (!filterInitialized) return;
    fetchBoard(filter);
  }, [filter, filterInitialized, fetchBoard]);

  // SortableJS for Desktop Kanban
  useEffect(() => {
    if (mode !== "board" || selectedTaskId !== null || loading) return;

    const instances: Sortable[] = [];
    const statuses: ProgressStatus[] = ["pending", "wip", "done"];

    for (const status of statuses) {
      const el = colRefs.current[status];
      if (!el) continue;

      const s = Sortable.create(el, {
        group: "kanban",
        animation: 150,
        draggable: ".kcard",
        ghostClass: "kcard--ghost",
        onStart: () => {
          if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
          setPreviewCard(null);
        },
        onEnd: async (evt) => {
          const targetCol = evt.to as HTMLElement;
          const targetStatus = (targetCol.dataset.column ||
            status) as ProgressStatus;
          const order = Array.from(
            targetCol.querySelectorAll<HTMLElement>(".kcard")
          )
            .map((node) => parseInt(node.dataset.id || "0", 10))
            .filter((n) => n > 0);

          try {
            const res = await fetch("/api/progresses/reorder", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: targetStatus, order }),
            });
            const json = await res.json();
            if (!res.ok || json.status !== "sukses") {
              toast.error(
                json.pesan || "Gagal menyimpan posisi. Coba lagi.",
                "Gagal"
              );
            }
            fetchBoard(filter);
          } catch {
            toast.error("Gagal menyimpan posisi. Coba lagi.", "Gagal");
            fetchBoard(filter);
          }
        },
      });
      instances.push(s);
    }

    return () => {
      instances.forEach((inst) => inst.destroy());
    };
  }, [mode, selectedTaskId, loading, boardData, filter, fetchBoard, toast]);

  const allCards = useMemo(
    () => [...boardData.pending, ...boardData.wip, ...boardData.done],
    [boardData]
  );

  const selectedTask = useMemo(
    () => allCards.find((c) => c.id === selectedTaskId) || null,
    [allCards, selectedTaskId]
  );

  const isFilterActive = filter.id_group > 0 || filter.id_project > 0;
  const totalBoardCards =
    boardData.pending.length + boardData.wip.length + boardData.done.length;

  const openAddTask = () => {
    setTaskModalMode("add");
    setEditingTaskId(null);
    setFormName("");
    setFormProjectId(projects[0] ? String(projects[0].id) : "");
    setFormDeadline(defaultDeadlinePlus7());
    setFormDescription("");
    setFormPriority("medium");
    setTaskModalOpen(true);
  };

  const openEditTask = (card: ProgressCard) => {
    setTaskModalMode("edit");
    setEditingTaskId(card.id);
    setFormName(card.name);
    setFormProjectId(String(card.project_id));
    setFormDeadline(card.deadline.slice(0, 10));
    setFormDescription(card.description || "");
    setFormPriority(card.priority);
    setTaskModalOpen(true);
  };

  const handleSubmitTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingTask(true);
    try {
      const payload = {
        ...(taskModalMode === "edit" ? { id: editingTaskId } : {}),
        name: formName,
        id_project: formProjectId,
        deadline: formDeadline,
        description: formDescription,
        priority: formPriority,
      };
      const res = await fetch("/api/progresses", {
        method: taskModalMode === "add" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok && json.status === "sukses") {
        toast.success(json.pesan, "Sukses");
        setTaskModalOpen(false);
        fetchBoard(filter);
      } else {
        toast.error(json.pesan || "Gagal menyimpan progres", "Gagal");
      }
    } catch {
      toast.error("Terjadi error di server", "Gagal");
    } finally {
      setSubmittingTask(false);
    }
  };

  const handleDeleteTask = async (id: number) => {
    const ok = await confirm("Apakah Anda yakin ingin menghapus progres ini?");
    if (!ok) return;
    try {
      const res = await fetch("/api/progresses", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const json = await res.json();
      if (res.ok && json.status === "sukses") {
        toast.success(json.pesan, "Sukses");
        fetchBoard(filter);
      } else {
        toast.error(json.pesan || "Gagal menghapus progres", "Gagal");
      }
    } catch {
      toast.error("Terjadi error di server", "Gagal");
    }
  };

  const handleArchiveTask = async (id: number) => {
    try {
      const res = await fetch("/api/progresses/archive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "archive" }),
      });
      const json = await res.json();
      if (res.ok && json.status === "sukses") {
        toast.success(json.pesan, "Sukses");
        fetchBoard(filter);
      } else {
        toast.error(json.pesan || "Gagal mengarsipkan progres", "Gagal");
      }
    } catch {
      toast.error("Terjadi error di server", "Gagal");
    }
  };

  const openFilterModal = () => {
    setDraftGroup(filter.id_group);
    setDraftProject(filter.id_project);
    setFilterModalOpen(true);
  };

  const applyFilter = (e: React.FormEvent) => {
    e.preventDefault();
    const next = { id_group: draftGroup, id_project: draftProject };
    localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(next));
    setFilter(next);
    setFilterModalOpen(false);
    toast.success("Filter diterapkan.", "Sukses");
  };

  const resetFilter = () => {
    const next = { id_group: 0, id_project: 0 };
    localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(next));
    setFilter(next);
    setDraftGroup(0);
    setDraftProject(0);
    setFilterModalOpen(false);
    toast.success("Filter direset.", "Sukses");
  };

  const showPreview = (card: ProgressCard, el: HTMLElement) => {
    const hasNotes = card.notes_preview && card.notes_preview.length > 0;
    const hasSubs = card.subtask_total > 0;
    if (!hasNotes && !hasSubs) return;

    if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    previewTimerRef.current = setTimeout(() => {
      const rect = el.getBoundingClientRect();
      const popWidth = 280;
      const left =
        rect.right + 12 + popWidth <= window.innerWidth
          ? rect.right + 12
          : Math.max(12, rect.left - popWidth - 12);
      const top = Math.min(rect.top, window.innerHeight - 240);
      setPreviewCard({ card, top: Math.max(16, top), left });
    }, 280);
  };

  const hidePreview = () => {
    if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    setPreviewCard(null);
  };

  const filteredModalProjects = useMemo(() => {
    if (draftGroup <= 0) return projects;
    return projects.filter((p) => p.group_id === draftGroup);
  }, [projects, draftGroup]);

  return (
    <AppShell navbar="board" userEmail={userEmail} isAdmin={isAdmin}>
      {loading ? (
        <div className="guard-card">
          <p className="guard-card__desc mb-0">Memuat...</p>
        </div>
      ) : mode === "empty_group" ? (
        <div className="guard-card">
          <h2 className="guard-card__title">Belum ada grup.</h2>
          <p className="guard-card__desc">
            Sebelum menambah progres, buat dulu minimal 1 grup.
          </p>
          <Link href="/group" className="btn btn-primary">
            Buat Grup
          </Link>
        </div>
      ) : mode === "empty_project" ? (
        <div className="guard-card">
          <h2 className="guard-card__title">Belum ada proyek.</h2>
          <p className="guard-card__desc">
            Tambahkan minimal 1 proyek untuk mulai melacak progres.
          </p>
          <Link href="/project" className="btn btn-primary">
            Tambah Proyek
          </Link>
        </div>
      ) : selectedTask ? (
        <TaskDetailView
          progress={selectedTask}
          onBack={() => setSelectedTaskId(null)}
          onEditTask={openEditTask}
          onChanged={() => fetchBoard(filter)}
        />
      ) : (
        <div id="board-view">
          {/* DESKTOP BOARD */}
          <div className="desktop-board">
            <div className="page-head">
              <h3 className="page-head__title">Board</h3>
              <div className="d-flex" style={{ gap: "8px" }}>
                <button
                  type="button"
                  className={`btn btn-outline-secondary btn-board-filter ${
                    isFilterActive ? "btn-filter-active" : ""
                  }`}
                  aria-label="Filter tugas"
                  title="Filter"
                  onClick={openFilterModal}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-add btn-progress-add"
                  onClick={openAddTask}
                >
                  Tambah Tugas
                </button>
              </div>
            </div>

            <div className="kanban">
              {COLUMNS.map((col) => {
                const cards = boardData[col.key] || [];
                return (
                  <div className="kanban__col" key={col.key}>
                    <div className="kanban__head">
                      <h5 className="kanban__label">{col.label}</h5>
                      <span className="kanban__count" data-count={col.key}>
                        {cards.length}
                      </span>
                    </div>
                    <div
                      className="kanban__cards"
                      data-column={col.key}
                      ref={(el) => {
                        colRefs.current[col.key] = el;
                      }}
                    >
                      {cards.length === 0 ? (
                        col.key === "pending" && totalBoardCards === 0 ? (
                          <div className="kanban__empty">
                            {isFilterActive
                              ? "Tidak ada tugas yang cocok dengan filter."
                              : "Belum ada progres. Kartu progres baru akan muncul di kolom Inbox."}
                          </div>
                        ) : (
                          <div className="kanban__empty">Belum ada kartu</div>
                        )
                      ) : (
                        cards.map((item) => {
                          const deadlineText = `${formatTanggal(item.deadline)}${
                            item.terlambat ? " · Terlambat" : ""
                          }`;
                          return (
                            <div
                              key={item.id}
                              className="kcard"
                              data-id={item.id}
                              style={
                                {
                                  "--kcolor": item.project_color,
                                } as React.CSSProperties
                              }
                              onClick={() => {
                                hidePreview();
                                setSelectedTaskId(item.id);
                              }}
                              onMouseEnter={(e) =>
                                showPreview(item, e.currentTarget)
                              }
                              onMouseLeave={hidePreview}
                            >
                              <div className="kcard__project">
                                <span
                                  className="dot"
                                  style={{ backgroundColor: item.project_color }}
                                />
                                {item.project_name}
                              </div>
                              <div className="kcard__title">{item.name}</div>
                              <button
                                type="button"
                                className="kcard__edit btn-progress-edit"
                                aria-label="Edit progres"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditTask(item);
                                }}
                              >
                                &#9998;
                              </button>
                              <button
                                type="button"
                                className="kcard__delete btn-card-delete"
                                aria-label="Hapus progres"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteTask(item.id);
                                }}
                              >
                                &times;
                              </button>
                              <div className="kcard__meta">
                                <span className={`chip chip--${item.priority}`}>
                                  {item.priority_label}
                                </span>
                                <span
                                  className={`kcard__deadline ${
                                    item.terlambat
                                      ? "kcard__deadline--overdue"
                                      : ""
                                  }`}
                                >
                                  {deadlineText}
                                </span>
                                {item.subtask_total > 0 && (
                                  <span className="kcard__subtask">
                                    {item.subtask_done}/{item.subtask_total} sub
                                  </span>
                                )}
                              </div>
                              {item.description && (
                                <div className="kcard__desc">
                                  {item.description}
                                </div>
                              )}
                              {col.key === "done" && (
                                <div className="kcard__archive">
                                  <button
                                    type="button"
                                    className="btn btn-soft btn-xs btn-card-archive"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleArchiveTask(item.id);
                                    }}
                                  >
                                    Arsipkan
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* MOBILE BOARD */}
          <div className="mobile-board">
            <div className="mstatus-cards">
              <div
                className={`mstatus-card ${
                  mobileStatus === "pending" ? "is-active" : ""
                }`}
                id="mstatus-pending"
                onClick={() => setMobileStatus("pending")}
              >
                <span className="mstatus-card__icon">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
                    <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
                  </svg>
                </span>
                <span className="mstatus-card__label">Inbox</span>
              </div>
              <div
                className={`mstatus-card ${
                  mobileStatus === "wip" ? "is-active" : ""
                }`}
                id="mstatus-wip"
                onClick={() => setMobileStatus("wip")}
              >
                <span className="mstatus-card__icon">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </span>
                <span className="mstatus-card__label">Progress</span>
              </div>
              <div
                className={`mstatus-card ${
                  mobileStatus === "done" ? "is-active" : ""
                }`}
                id="mstatus-done"
                onClick={() => setMobileStatus("done")}
              >
                <span className="mstatus-card__icon">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                </span>
                <span className="mstatus-card__label">Done</span>
              </div>
            </div>

            <div className="mpanel">
              <div className="mpanel__head">
                <div
                  className="d-flex align-items-center"
                  style={{ gap: "10px" }}
                >
                  <h4 className="mpanel__title" id="mpanel-title">
                    {COLUMNS.find((c) => c.key === mobileStatus)?.label}
                  </h4>
                  <span className="mpanel__count" id="mpanel-count">
                    {(boardData[mobileStatus] || []).length}
                  </span>
                </div>
                <button
                  type="button"
                  className={`btn-board-filter mpanel__filter-btn ${
                    isFilterActive ? "btn-filter-active" : ""
                  }`}
                  style={{ background: "transparent", border: 0 }}
                  aria-label="Filter tugas"
                  title="Filter"
                  onClick={openFilterModal}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                  </svg>
                </button>
              </div>

              <div className="mpanel__viewport">
                <div
                  className="mpanel__track"
                  id="mpanel-track"
                  style={{
                    transform: `translateX(${STATUS_TRANSLATE[mobileStatus]})`,
                    transition: "transform 0.35s cubic-bezier(0.25, 1, 0.5, 1)",
                  }}
                >
                  {COLUMNS.map((col) => {
                    const cards = boardData[col.key] || [];
                    return (
                      <div
                        className="mpanel__col"
                        data-mcol={col.key}
                        key={col.key}
                      >
                        <div className="mpanel__list">
                          {cards.length === 0 ? (
                            <div className="kanban__empty">Belum ada kartu</div>
                          ) : (
                            cards.map((item) => {
                              const deadlineText = `${formatTanggal(
                                item.deadline
                              )}${item.terlambat ? " · Terlambat" : ""}`;
                              const isActionsOpen =
                                openMobileActionsId === item.id;
                              return (
                                <div
                                  key={item.id}
                                  className="mcard-wrapper"
                                  data-id={item.id}
                                >
                                  <div
                                    className="mcard"
                                    style={
                                      {
                                        "--kcolor":
                                          item.project_color || "#141414",
                                      } as React.CSSProperties
                                    }
                                    onClick={() => setSelectedTaskId(item.id)}
                                  >
                                    <div className="d-flex justify-content-between align-items-start">
                                      <div className="mcard__project">
                                        <span
                                          className="dot"
                                          style={{
                                            backgroundColor:
                                              item.project_color || "#141414",
                                          }}
                                        />
                                        {item.project_name}
                                      </div>
                                      <button
                                        type="button"
                                        className="btn btn-outline-secondary btn-xs"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setOpenMobileActionsId(
                                            isActionsOpen ? null : item.id
                                          );
                                        }}
                                      >
                                        &hellip;
                                      </button>
                                    </div>
                                    <div className="mcard__title">
                                      {item.name}
                                    </div>
                                    <div className="mcard__meta">
                                      <span
                                        className={`chip chip--${item.priority}`}
                                      >
                                        {item.priority_label}
                                      </span>
                                      <span
                                        className={`mcard__deadline ${
                                          item.terlambat
                                            ? "mcard__deadline--overdue"
                                            : ""
                                        }`}
                                      >
                                        {deadlineText}
                                      </span>
                                      {item.subtask_total > 0 && (
                                        <span className="kcard__subtask">
                                          {item.subtask_done}/
                                          {item.subtask_total} sub
                                        </span>
                                      )}
                                    </div>
                                    {item.description && (
                                      <div className="mcard__desc">
                                        {item.description}
                                      </div>
                                    )}
                                    {isActionsOpen && (
                                      <div
                                        className="d-flex flex-wrap mt-2 pt-2 border-top"
                                        style={{ gap: "6px" }}
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <button
                                          type="button"
                                          className="btn btn-outline-secondary btn-xs"
                                          onClick={() => openEditTask(item)}
                                        >
                                          Edit
                                        </button>
                                        {col.key === "done" && (
                                          <button
                                            type="button"
                                            className="btn btn-soft btn-xs"
                                            onClick={() =>
                                              handleArchiveTask(item.id)
                                            }
                                          >
                                            Arsipkan
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          className="btn btn-outline-danger btn-xs"
                                          onClick={() =>
                                            handleDeleteTask(item.id)
                                          }
                                        >
                                          Hapus
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="button"
              className="mobile-fab btn-progress-add"
              aria-label="Tambah Tugas"
              title="Tambah Tugas"
              onClick={openAddTask}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* HOVER PREVIEW POPOVER */}
      {previewCard && (
        <div
          id="preview-pop"
          className="preview-pop"
          style={{
            top: `${previewCard.top}px`,
            left: `${previewCard.left}px`,
          }}
        >
          {previewCard.card.notes_preview && (
            <div className="preview-pop__section">
              <div className="preview-pop__label">Catatan</div>
              <div className="preview-pop__notes">
                {previewCard.card.notes_preview}
                {previewCard.card.notes_truncated ? "..." : ""}
              </div>
            </div>
          )}
          {previewCard.card.subtask_total > 0 && (
            <div className="preview-pop__section">
              <div className="preview-pop__label">
                Sub Tugas ({previewCard.card.subtask_done}/
                {previewCard.card.subtask_total})
              </div>
              {COLUMNS.map((col) => {
                const list = previewCard.card.subtasks[col.key] || [];
                const hidden = previewCard.card.subtask_hidden[col.key] || 0;
                if (list.length === 0) return null;
                return (
                  <div key={col.key} className="preview-pop__group">
                    <div className="preview-pop__group-title">{col.label}</div>
                    <ul className="preview-pop__list">
                      {list.map((name, idx) => (
                        <li key={idx}>{name}</li>
                      ))}
                      {hidden > 0 && (
                        <li className="text-muted">+{hidden} lainnya</li>
                      )}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL ADD / EDIT PROGRESS */}
      <ModalFrame
        open={taskModalOpen}
        title={taskModalMode === "add" ? "Tambah Tugas" : "Edit Tugas"}
        onClose={() => setTaskModalOpen(false)}
      >
        <form
          id={
            taskModalMode === "add"
              ? "form-progress-add"
              : "form-progress-edit"
          }
          onSubmit={handleSubmitTask}
        >
          <div className="form-group">
            <label htmlFor="progress-name">Nama Progres</label>
            <input
              id="progress-name"
              type="text"
              className="form-control"
              required
              maxLength={150}
              autoFocus
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="progress-project">Proyek</label>
            <select
              id="progress-project"
              className="form-control"
              required
              value={formProjectId}
              onChange={(e) => setFormProjectId(e.target.value)}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.group_name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="progress-deadline">Deadline</label>
            <input
              id="progress-deadline"
              type="date"
              className="form-control"
              required
              value={formDeadline}
              onChange={(e) => setFormDeadline(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="progress-desc">Deskripsi</label>
            <textarea
              id="progress-desc"
              className="form-control"
              rows={2}
              maxLength={1000}
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="progress-priority">Prioritas</label>
            <select
              id="progress-priority"
              className="form-control"
              value={formPriority}
              onChange={(e) => setFormPriority(e.target.value as Priority)}
            >
              <option value="low">Rendah</option>
              <option value="medium">Sedang</option>
              <option value="high">Tinggi</option>
            </select>
          </div>
          <div className="d-flex justify-content-end" style={{ gap: "8px" }}>
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => setTaskModalOpen(false)}
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submittingTask}
            >
              {submittingTask ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </ModalFrame>

      {/* MODAL FILTER BOARD */}
      <ModalFrame
        open={filterModalOpen}
        title="Filter Board"
        onClose={() => setFilterModalOpen(false)}
      >
        <form id="form-board-filter" onSubmit={applyFilter}>
          <div className="form-group">
            <label htmlFor="filter-group">Grup</label>
            <select
              id="filter-group"
              className="form-control"
              value={draftGroup}
              onChange={(e) => {
                setDraftGroup(Number(e.target.value));
                setDraftProject(0);
              }}
            >
              <option value={0}>Semua Grup</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="filter-project">Proyek</label>
            <select
              id="filter-project"
              className="form-control"
              value={draftProject}
              onChange={(e) => setDraftProject(Number(e.target.value))}
            >
              <option value={0}>Semua Proyek</option>
              {filteredModalProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="d-flex justify-content-between">
            <button
              type="button"
              className="btn btn-outline-secondary btn-filter-reset"
              onClick={resetFilter}
            >
              Reset
            </button>
            <button type="submit" className="btn btn-primary">
              Terapkan
            </button>
          </div>
        </form>
      </ModalFrame>
    </AppShell>
  );
}
