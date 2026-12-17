"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { ModalFrame } from "@/components/ModalFrame";
import { ActionDropdown } from "@/components/ActionDropdown";
import { UbuntuFolderIcon } from "@/components/UbuntuFolderIcon";
import { ViewModeToggle, type CrudViewMode } from "@/components/ViewModeToggle";
import { useToast } from "@/components/ToastProvider";
import { useConfirm } from "@/components/ConfirmProvider";
import { useAuthUser } from "@/lib/useAuthUser";
import { ensureHttpScheme, PROJECT_PALETTE } from "@/lib/format";
import type { Project, ProjectGroup } from "@/types/tracker";

export default function ProjectPage() {
  const { userEmail, isAdmin } = useAuthUser();
  const toast = useToast();
  const confirm = useConfirm();

  const [projects, setProjects] = useState<Project[]>([]);
  const [groups, setGroups] = useState<ProjectGroup[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterProject, setFilterProject] = useState("");
  const [filterGroup, setFilterGroup] = useState("");
  const [filterDomain, setFilterDomain] = useState("");
  const [filterDir, setFilterDir] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<CrudViewMode>("folder");

  useEffect(() => {
    const saved = window.localStorage.getItem("tracker_project_view_mode");
    if (saved === "folder" || saved === "table") {
      setViewMode(saved);
    }
  }, []);

  const handleViewModeChange = (next: CrudViewMode) => {
    setViewMode(next);
    window.localStorage.setItem("tracker_project_view_mode", next);
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formGroupId, setFormGroupId] = useState("");
  const [formDomain, setFormDomain] = useState("");
  const [formDir, setFormDir] = useState("");
  const [formColor, setFormColor] = useState(PROJECT_PALETTE[0]);
  const [submitting, setSubmitting] = useState(false);

  const [previewProject, setPreviewProject] = useState<{
    project: Project;
    top: number;
    left: number;
  } | null>(null);
  const previewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    };
  }, []);

  const showPreview = (project: Project, el: HTMLElement) => {
    if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    previewTimerRef.current = setTimeout(() => {
      const rect = el.getBoundingClientRect();
      const popWidth = 280;
      const left =
        rect.right + 12 + popWidth <= window.innerWidth
          ? rect.right + 12
          : Math.max(12, rect.left - popWidth - 12);
      const top = Math.min(rect.top, window.innerHeight - 240);
      setPreviewProject({ project, top: Math.max(16, top), left });
    }, 280);
  };

  const hidePreview = () => {
    if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    setPreviewProject(null);
  };

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/projects");
      const json = await res.json();
      if (json.status === "sukses") {
        setProjects(json.data || []);
        setGroups(json.groups || []);
      }
    } catch {
      toast.error("Gagal memuat proyek");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (
        filterProject &&
        !p.name.toLowerCase().includes(filterProject.toLowerCase())
      )
        return false;
      if (
        filterGroup &&
        !(p.group_name || "").toLowerCase().includes(filterGroup.toLowerCase())
      )
        return false;
      if (
        filterDomain &&
        !p.domain.toLowerCase().includes(filterDomain.toLowerCase())
      )
        return false;
      if (
        filterDir &&
        !p.directory_path.toLowerCase().includes(filterDir.toLowerCase())
      )
        return false;
      return true;
    });
  }, [projects, filterProject, filterGroup, filterDomain, filterDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const openAdd = () => {
    setModalMode("add");
    setEditingProject(null);
    setFormName("");
    setFormDescription("");
    setFormGroupId(groups[0] ? String(groups[0].id) : "");
    setFormDomain("");
    setFormDir("");
    setFormColor(PROJECT_PALETTE[projects.length % PROJECT_PALETTE.length]);
    setModalOpen(true);
  };

  const openEdit = (p: Project) => {
    hidePreview();
    setModalMode("edit");
    setEditingProject(p);
    setFormName(p.name);
    setFormDescription(p.description || "");
    setFormGroupId(String(p.group_id));
    setFormDomain(p.domain);
    setFormDir(p.directory_path);
    setFormColor(p.color || PROJECT_PALETTE[0]);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const resolvedGroupId = formGroupId || (groups[0] ? String(groups[0].id) : "");
      const payload = {
        ...(modalMode === "edit" ? { id: editingProject?.id } : {}),
        name: formName,
        description: formDescription,
        id_group: resolvedGroupId,
        domain: formDomain,
        directory_path: formDir,
        color: formColor,
      };
      const res = await fetch("/api/projects", {
        method: modalMode === "add" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok && json.status === "sukses") {
        toast.success(json.pesan, "Sukses");
        setModalOpen(false);
        loadProjects();
      } else {
        toast.error(json.pesan || "Gagal menyimpan proyek", "Gagal");
      }
    } catch {
      toast.error("Terjadi error di server", "Gagal");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (p: Project) => {
    const ok = await confirm("Apakah Anda yakin ingin menghapus proyek ini?");
    if (!ok) return false;
    try {
      const res = await fetch("/api/projects", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: p.id }),
      });
      const json = await res.json();
      if (res.ok && json.status === "sukses") {
        toast.success(json.pesan, "Sukses");
        loadProjects();
        return true;
      } else {
        toast.error(json.pesan || "Gagal menghapus proyek", "Gagal");
        return false;
      }
    } catch {
      toast.error("Terjadi error di server", "Gagal");
      return false;
    }
  };

  const isEmptyGroup = !loading && groups.length === 0;

  return (
    <AppShell navbar="project" userEmail={userEmail} isAdmin={isAdmin}>
      {isEmptyGroup ? (
        <>
          <div className="page-head">
            <h3 className="page-head__title">Proyek</h3>
          </div>
          <div className="guard-banner" role="alert">
            <div>
              <p className="guard-banner__title">Belum ada grup.</p>
              <p className="guard-banner__desc">
                Proyek wajib terhubung ke grup. Buat grup terlebih dahulu.
              </p>
            </div>
            <div>
              <Link href="/group" className="btn btn-primary">
                Buat Grup &rarr;
              </Link>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="page-head">
            <h3 className="page-head__title">Proyek</h3>
            <div className="page-head__actions">
              <ViewModeToggle mode={viewMode} onChange={handleViewModeChange} />
              <button
                type="button"
                className="btn btn-primary btn-add btn-project-add"
                onClick={openAdd}
              >
                Tambah Proyek
              </button>
            </div>
          </div>

          {viewMode === "folder" ? (
            <div>
              <div className="folder-toolbar">
                <input
                  type="text"
                  className="form-control folder-toolbar__search"
                  placeholder="Cari nama proyek..."
                  value={filterProject}
                  onChange={(e) => {
                    setFilterProject(e.target.value);
                    setPage(1);
                  }}
                />
                <select
                  className="form-control folder-toolbar__filter"
                  value={filterGroup}
                  onChange={(e) => {
                    setFilterGroup(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Semua Grup</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.name}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              {loading ? (
                <div className="folder-empty">Memuat...</div>
              ) : paged.length === 0 ? (
                <div className="folder-empty">Belum ada proyek.</div>
              ) : (
                <div className="folder-grid">
                  {paged.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="folder-item"
                      onClick={() => openEdit(p)}
                      onMouseEnter={(e) => showPreview(p, e.currentTarget)}
                      onMouseLeave={hidePreview}
                    >
                      <div className="folder-item__icon">
                        <UbuntuFolderIcon color={p.color || "#262626"} />
                      </div>
                      <span className="folder-item__name">{p.name}</span>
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
                    className={`paginate_button previous ${
                      safePage <= 1 ? "disabled" : ""
                    }`}
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <span>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (n) => (
                        <button
                          key={n}
                          type="button"
                          className={`paginate_button ${
                            n === safePage ? "current" : ""
                          }`}
                          onClick={() => setPage(n)}
                        >
                          {n}
                        </button>
                      )
                    )}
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
                <table className="table dataTable no-footer" id="tabel-project">
                  <thead>
                    <tr>
                      <th>Proyek</th>
                      <th>Grup</th>
                      <th>Domain</th>
                      <th>Direktori</th>
                      <th>Jumlah Progres</th>
                      <th style={{ width: "1%" }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={6} className="dataTables_empty">
                          Memuat...
                        </td>
                      </tr>
                    ) : paged.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="dataTables_empty">
                          Belum ada proyek.
                        </td>
                      </tr>
                    ) : (
                      paged.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <span className="dot-label">
                              <span
                                className="dot"
                                style={{ backgroundColor: p.color }}
                              />
                              {p.name}
                            </span>
                          </td>
                          <td>{p.group_name}</td>
                          <td>
                            <a
                              href={ensureHttpScheme(p.domain)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {p.domain}
                            </a>
                          </td>
                          <td>
                            <code>{p.directory_path}</code>
                          </td>
                          <td>{p.progress_count ?? 0}</td>
                          <td>
                            <ActionDropdown
                              onEdit={() => openEdit(p)}
                              onDelete={() => handleDelete(p)}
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
                          value={filterProject}
                          onChange={(e) => {
                            setFilterProject(e.target.value);
                            setPage(1);
                          }}
                        />
                      </th>
                      <th>
                        <input
                          type="text"
                          className="form-control w-100"
                          value={filterGroup}
                          onChange={(e) => {
                            setFilterGroup(e.target.value);
                            setPage(1);
                          }}
                        />
                      </th>
                      <th>
                        <input
                          type="text"
                          className="form-control w-100"
                          value={filterDomain}
                          onChange={(e) => {
                            setFilterDomain(e.target.value);
                            setPage(1);
                          }}
                        />
                      </th>
                      <th>
                        <input
                          type="text"
                          className="form-control w-100"
                          value={filterDir}
                          onChange={(e) => {
                            setFilterDir(e.target.value);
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
                      className={`paginate_button previous ${
                        safePage <= 1 ? "disabled" : ""
                      }`}
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </button>
                    <span>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                        (n) => (
                          <button
                            key={n}
                            type="button"
                            className={`paginate_button ${
                              n === safePage ? "current" : ""
                            }`}
                            onClick={() => setPage(n)}
                          >
                            {n}
                          </button>
                        )
                      )}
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
        </>
      )}

      <ModalFrame
        open={modalOpen}
        title={modalMode === "add" ? "Tambah Proyek" : "Edit Proyek"}
        onClose={() => setModalOpen(false)}
      >
        <form
          id={modalMode === "add" ? "form-project-add" : "form-project-edit"}
          onSubmit={handleSubmit}
        >
          <div className="form-group">
            <label htmlFor="project-name">Nama Proyek</label>
            <input
              id="project-name"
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
            <label htmlFor="project-desc">Deskripsi</label>
            <textarea
              id="project-desc"
              className="form-control"
              rows={2}
              maxLength={1000}
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="project-group">Grup</label>
            <select
              id="project-group"
              className="form-control"
              required
              value={formGroupId || (groups[0] ? String(groups[0].id) : "")}
              onChange={(e) => setFormGroupId(e.target.value)}
            >
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="project-domain">Domain</label>
            <input
              id="project-domain"
              type="text"
              className="form-control"
              required
              maxLength={255}
              placeholder="contoh.com"
              value={formDomain}
              onChange={(e) => setFormDomain(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="project-dir">Direktori</label>
            <input
              id="project-dir"
              type="text"
              className="form-control"
              required
              maxLength={255}
              placeholder="/var/www/proyek"
              value={formDir}
              onChange={(e) => setFormDir(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="project-color">Warna</label>
            <div className="d-flex align-items-center" style={{ gap: "12px" }}>
              <input
                id="project-color"
                type="color"
                className="form-control form-control-color"
                value={formColor}
                onChange={(e) => setFormColor(e.target.value)}
              />
              <span className="color-caption">{formColor}</span>
            </div>
          </div>
          <div
            className={`d-flex align-items-center ${
              modalMode === "edit"
                ? "justify-content-between"
                : "justify-content-end"
            }`}
            style={{ gap: "8px" }}
          >
            {modalMode === "edit" && editingProject && (
              <button
                type="button"
                className="btn btn-outline-danger"
                onClick={async () => {
                  const deleted = await handleDelete(editingProject);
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

      {previewProject && (
        <div
          id="preview-pop"
          className="preview-pop"
          style={{
            top: `${previewProject.top}px`,
            left: `${previewProject.left}px`,
          }}
        >
          <div className="preview-pop__title">
            <span className="dot-label">
              <span
                className="dot"
                style={{ backgroundColor: previewProject.project.color }}
              />
              {previewProject.project.name}
            </span>
          </div>
          <div className="preview-pop__row">
            <span className="preview-pop__label">Grup</span>
            {previewProject.project.group_name || "-"}
          </div>
          <div className="preview-pop__row">
            <span className="preview-pop__label">Domain</span>
            {previewProject.project.domain}
          </div>
          <div className="preview-pop__row">
            <span className="preview-pop__label">Direktori</span>
            <code>{previewProject.project.directory_path}</code>
          </div>
          <div className="preview-pop__row">
            <span className="preview-pop__label">Jumlah Progres</span>
            {previewProject.project.progress_count ?? 0} progres
          </div>
          {previewProject.project.description && (
            <div className="preview-pop__row">
              <span className="preview-pop__label">Deskripsi</span>
              {previewProject.project.description}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
