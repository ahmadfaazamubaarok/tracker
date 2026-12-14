"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { useConfirm } from "@/components/ConfirmProvider";
import { useAuthUser } from "@/lib/useAuthUser";
import { formatTanggal } from "@/lib/format";
import type { ProgressCard } from "@/types/tracker";

export default function ArchivePage() {
  const { userEmail, isAdmin } = useAuthUser();
  const toast = useToast();
  const confirm = useConfirm();

  const [items, setItems] = useState<ProgressCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterName, setFilterName] = useState("");
  const [filterProject, setFilterProject] = useState("");
  const [filterGroup, setFilterGroup] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const loadArchive = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/progresses?archived=1");
      const json = await res.json();
      if (json.status === "sukses") {
        setItems(json.data || []);
      }
    } catch {
      toast.error("Gagal memuat arsip");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadArchive();
  }, [loadArchive]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (
        filterName &&
        !item.name.toLowerCase().includes(filterName.toLowerCase())
      )
        return false;
      if (
        filterProject &&
        !item.project_name.toLowerCase().includes(filterProject.toLowerCase())
      )
        return false;
      if (
        filterGroup &&
        !item.group_name.toLowerCase().includes(filterGroup.toLowerCase())
      )
        return false;
      return true;
    });
  }, [items, filterName, filterProject, filterGroup]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const handleRestore = async (id: number) => {
    try {
      const res = await fetch("/api/progresses/archive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "restore" }),
      });
      const json = await res.json();
      if (res.ok && json.status === "sukses") {
        toast.success(json.pesan, "Sukses");
        loadArchive();
      } else {
        toast.error(json.pesan || "Gagal memulihkan", "Gagal");
      }
    } catch {
      toast.error("Terjadi error di server", "Gagal");
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm(
      "Apakah Anda yakin ingin menghapus progres ini secara permanen?"
    );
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
        loadArchive();
      } else {
        toast.error(json.pesan || "Gagal menghapus", "Gagal");
      }
    } catch {
      toast.error("Terjadi error di server", "Gagal");
    }
  };

  return (
    <AppShell navbar="archive" userEmail={userEmail} isAdmin={isAdmin}>
      <div className="page-head">
        <div>
          <h3 className="page-head__title">Arsip</h3>
          <p className="page-head__desc">
            Progres selesai yang sudah diarsipkan.
          </p>
        </div>
      </div>

      <div className="table-card">
        <div className="table-responsive">
          <div className="dataTables_wrapper no-footer">
            <table className="table dataTable no-footer" id="tabel-archive">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Proyek</th>
                  <th>Grup</th>
                  <th>Prioritas</th>
                  <th>Deadline</th>
                  <th>Diarsipkan</th>
                  <th style={{ width: "1%" }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="dataTables_empty">
                      Memuat...
                    </td>
                  </tr>
                ) : paged.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="dataTables_empty">
                      Belum ada arsip.
                    </td>
                  </tr>
                ) : (
                  paged.map((item) => (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td>
                        <span className="dot-label">
                          <span
                            className="dot"
                            style={{ backgroundColor: item.project_color }}
                          />
                          {item.project_name}
                        </span>
                      </td>
                      <td>{item.group_name}</td>
                      <td>
                        <span className={`chip chip--${item.priority}`}>
                          {item.priority_label}
                        </span>
                      </td>
                      <td>{formatTanggal(item.deadline)}</td>
                      <td>{formatTanggal(item.archived_at)}</td>
                      <td>
                        <div className="d-flex" style={{ gap: "6px" }}>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-xs btn-archive-restore"
                            onClick={() => handleRestore(item.id)}
                          >
                            Pulihkan
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-xs btn-progress-delete"
                            onClick={() => handleDelete(item.id)}
                            title="Hapus permanen"
                          >
                            &times;
                          </button>
                        </div>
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
                      value={filterName}
                      onChange={(e) => {
                        setFilterName(e.target.value);
                        setPage(1);
                      }}
                    />
                  </th>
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
                  <th></th>
                  <th></th>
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
    </AppShell>
  );
}
