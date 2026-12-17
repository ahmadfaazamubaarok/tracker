"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ModalFrame } from "@/components/ModalFrame";
import { ActionDropdown } from "@/components/ActionDropdown";
import { UbuntuFolderIcon } from "@/components/UbuntuFolderIcon";
import { ViewModeToggle, type CrudViewMode } from "@/components/ViewModeToggle";
import { useToast } from "@/components/ToastProvider";
import { useConfirm } from "@/components/ConfirmProvider";
import { useAuthUser } from "@/lib/useAuthUser";
import type { ProjectGroup } from "@/types/tracker";

export default function GroupPage() {
  const { userEmail, isAdmin } = useAuthUser();
  const toast = useToast();
  const confirm = useConfirm();

  const [groups, setGroups] = useState<ProjectGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchName, setSearchName] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<CrudViewMode>("folder");

  useEffect(() => {
    const saved = window.localStorage.getItem("tracker_group_view_mode");
    if (saved === "folder" || saved === "table") {
      setViewMode(saved);
    }
  }, []);

  const handleViewModeChange = (next: CrudViewMode) => {
    setViewMode(next);
    window.localStorage.setItem("tracker_group_view_mode", next);
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [editingGroup, setEditingGroup] = useState<ProjectGroup | null>(null);
  const [formName, setFormName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [previewGroup, setPreviewGroup] = useState<{
    group: ProjectGroup;
    top: number;
    left: number;
  } | null>(null);
  const previewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    };
  }, []);

  const showPreview = (group: ProjectGroup, el: HTMLElement) => {
    if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    previewTimerRef.current = setTimeout(() => {
      const rect = el.getBoundingClientRect();
      const popWidth = 260;
      const left =
        rect.right + 12 + popWidth <= window.innerWidth
          ? rect.right + 12
          : Math.max(12, rect.left - popWidth - 12);
      const top = Math.min(rect.top, window.innerHeight - 160);
      setPreviewGroup({ group, top: Math.max(16, top), left });
    }, 280);
  };

  const hidePreview = () => {
    if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    setPreviewGroup(null);
  };

  const loadGroups = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/groups");
      const json = await res.json();
      if (json.status === "sukses") {
        setGroups(json.data || []);
      }
    } catch {
      toast.error("Gagal memuat grup");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const filtered = useMemo(() => {
    const q = searchName.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) => g.name.toLowerCase().includes(q));
  }, [groups, searchName]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const openAdd = () => {
    setModalMode("add");
    setEditingGroup(null);
    setFormName("");
    setModalOpen(true);
  };

  const openEdit = (g: ProjectGroup) => {
    hidePreview();
    setModalMode("edit");
    setEditingGroup(g);
    setFormName(g.name);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/groups", {
        method: modalMode === "add" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          modalMode === "add"
            ? { name: formName }
            : { id: editingGroup?.id, name: formName }
        ),
      });
      const json = await res.json();
      if (res.ok && json.status === "sukses") {
        toast.success(json.pesan, "Sukses");
        setModalOpen(false);
        loadGroups();
      } else {
        toast.error(json.pesan || "Gagal menyimpan grup", "Gagal");
      }
    } catch {
      toast.error("Terjadi error di server", "Gagal");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (g: ProjectGroup) => {
    const ok = await confirm("Apakah Anda yakin ingin menghapus grup ini?");
    if (!ok) return false;
    try {
      const res = await fetch("/api/groups", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: g.id }),
      });
      const json = await res.json();
      if (res.ok && json.status === "sukses") {
        toast.success(json.pesan, "Sukses");
        loadGroups();
        return true;
      } else {
        toast.error(json.pesan || "Gagal menghapus grup", "Gagal");
        return false;
      }
    } catch {
      toast.error("Terjadi error di server", "Gagal");
      return false;
    }
  };

  return (
    <AppShell navbar="group" userEmail={userEmail} isAdmin={isAdmin}>
      <div className="page-head">
        <h3 className="page-head__title">Grup</h3>
        <div className="page-head__actions">
          <ViewModeToggle mode={viewMode} onChange={handleViewModeChange} />
          <button
            type="button"
            className="btn btn-primary btn-add btn-group-add"
            onClick={openAdd}
          >
            Tambah Grup
          </button>
        </div>
      </div>

      {viewMode === "folder" ? (
        <div>
          <div className="folder-toolbar">
            <input
              type="text"
              className="form-control folder-toolbar__search"
              placeholder="Cari nama grup..."
              value={searchName}
              onChange={(e) => {
                setSearchName(e.target.value);
                setPage(1);
              }}
            />
          </div>

          {loading ? (
            <div className="folder-empty">Memuat...</div>
          ) : paged.length === 0 ? (
            <div className="folder-empty">Belum ada grup.</div>
          ) : (
            <div className="folder-grid">
              {paged.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className="folder-item"
                  onClick={() => openEdit(g)}
                  onMouseEnter={(e) => showPreview(g, e.currentTarget)}
                  onMouseLeave={hidePreview}
                >
                  <div className="folder-item__icon">
                    <UbuntuFolderIcon color="#262626" />
                  </div>
                  <span className="folder-item__name">{g.name}</span>
                </button>
              ))}
            </div>
          )}

          <div className="d-flex justify-content-end align-items-center flex-wrap mt-3">
            <div className="dataTables_length">
              <label>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </label>
            </div>
            <div className="dataTables_paginate paging_simple_numbers">
              <button
                type="button"
                className={`paginate_button previous ${safePage <= 1 ? "disabled" : ""}`}
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`paginate_button ${n === safePage ? "current" : ""}`}
                    onClick={() => setPage(n)}
                  >
                    {n}
                  </button>
                ))}
              </span>
              <button
                type="button"
                className={`paginate_button next ${
                  safePage >= totalPages ? "disabled" : ""
                }`}
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="table-card">
        <div className="table-responsive">
          <div className="dataTables_wrapper no-footer">
            <table className="table dataTable no-footer" id="tabel-group">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Jumlah Proyek</th>
                  <th style={{ width: "1%" }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={3} className="dataTables_empty">
                      Memuat...
                    </td>
                  </tr>
                ) : paged.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="dataTables_empty">
                      Belum ada grup.
                    </td>
                  </tr>
                ) : (
                  paged.map((g) => (
                    <tr key={g.id}>
                      <td>{g.name}</td>
                      <td>{g.project_count ?? 0}</td>
                      <td>
                        <ActionDropdown
                          onEdit={() => openEdit(g)}
                          onDelete={() => handleDelete(g)}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="filter">
                <tr>
                  <th>
                    <input
                      type="text"
                      className="form-control w-100"
                      value={searchName}
                      onChange={(e) => {
                        setSearchName(e.target.value);
                        setPage(1);
                      }}
                    />
                  </th>
                  <th></th>
                  <th></th>
                </tr>
              </tfoot>
            </table>

            <div className="d-flex justify-content-end align-items-center flex-wrap mt-3">
              <div className="dataTables_length">
                <label>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </label>
              </div>
              <div className="dataTables_paginate paging_simple_numbers">
                <button
                  type="button"
                  className={`paginate_button previous ${safePage <= 1 ? "disabled" : ""}`}
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <span>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`paginate_button ${n === safePage ? "current" : ""}`}
                      onClick={() => setPage(n)}
                    >
                      {n}
                    </button>
                  ))}
                </span>
                <button
                  type="button"
                  className={`paginate_button next ${
                    safePage >= totalPages ? "disabled" : ""
                  }`}
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      <ModalFrame
        open={modalOpen}
        title={modalMode === "add" ? "Tambah Grup" : "Edit Grup"}
        onClose={() => setModalOpen(false)}
      >
        <form
          id={modalMode === "add" ? "form-group-add" : "form-group-edit"}
          onSubmit={handleSubmit}
        >
          <div className="form-group">
            <label htmlFor="group-name">Nama Grup</label>
            <input
              id="group-name"
              type="text"
              name="name"
              className="form-control"
              required
              maxLength={150}
              autoFocus
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
            />
          </div>
          <div
            className={`d-flex align-items-center ${
              modalMode === "edit"
                ? "justify-content-between"
                : "justify-content-end"
            }`}
            style={{ gap: "8px" }}
          >
            {modalMode === "edit" && editingGroup && (
              <button
                type="button"
                className="btn btn-outline-danger"
                onClick={async () => {
                  const deleted = await handleDelete(editingGroup);
                  if (deleted) setModalOpen(false);
                }}
              >
                Hapus
              </button>
            )}
            <div className="d-flex" style={{ gap: "8px" }}>
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setModalOpen(false)}
              >
                Batal
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </div>
        </form>
      </ModalFrame>

      {previewGroup && (
        <div
          id="preview-pop"
          className="preview-pop"
          style={{
            top: `${previewGroup.top}px`,
            left: `${previewGroup.left}px`,
          }}
        >
          <div className="preview-pop__title">{previewGroup.group.name}</div>
          <div className="preview-pop__row">
            <span className="preview-pop__label">Jumlah Proyek</span>
            {previewGroup.group.project_count ?? 0} proyek
          </div>
        </div>
      )}
    </AppShell>
  );
}
