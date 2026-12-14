"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ModalFrame } from "@/components/ModalFrame";
import { useToast } from "@/components/ToastProvider";
import { useConfirm } from "@/components/ConfirmProvider";
import { createClient } from "@/lib/supabase/client";

interface UserRow {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: "admin" | "members";
  active: boolean;
}

export default function UsersPage() {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [userEmail, setUserEmail] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUserId, setCurrentUserId] = useState("");
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"members" | "admin">("members");
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/auth/users");
    if (res.status === 403) {
      router.push("/");
      return;
    }
    const json = await res.json();
    if (json.status === "sukses") {
      setUsers(json.data || []);
    }
    setLoading(false);
  }, [router]);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.push("/auth/login");
        return;
      }
      const adminFlag =
        data.user.app_metadata?.role === "admin" ||
        data.user.user_metadata?.role === "admin";
      if (!adminFlag) {
        router.push("/");
        return;
      }
      setUserEmail(data.user.email ?? "");
      setCurrentUserId(data.user.id);
      setIsAdmin(true);
      loadUsers();
    });
  }, [router, loadUsers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          email,
          password,
          role,
        }),
      });
      const json = await res.json();
      if (res.ok && json.status === "sukses") {
        toast.success(json.pesan);
        setModalOpen(false);
        setFirstName("");
        setLastName("");
        setEmail("");
        setPassword("");
        setRole("members");
        loadUsers();
      } else {
        toast.error(json.pesan || "Gagal menambahkan pengguna.");
      }
    } catch {
      toast.error("Terjadi error di server");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (u: UserRow) => {
    const ok = await confirm(`Apakah Anda yakin ingin menghapus pengguna ${u.email}?`);
    if (!ok) return;
    try {
      const res = await fetch("/api/auth/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: u.id }),
      });
      const json = await res.json();
      if (res.ok && json.status === "sukses") {
        toast.success(json.pesan);
        loadUsers();
      } else {
        toast.error(json.pesan || "Gagal menghapus pengguna.");
      }
    } catch {
      toast.error("Terjadi error di server");
    }
  };

  return (
    <AppShell navbar="auth" userEmail={userEmail} isAdmin={isAdmin}>
      <div className="page-head">
        <h3 className="page-head__title">Pengguna</h3>
        <div>
          <button
            type="button"
            className="btn btn-primary btn-add"
            onClick={() => setModalOpen(true)}
          >
            Tambah Pengguna
          </button>
        </div>
      </div>

      <div className="table-card">
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Email</th>
                <th>Peran</th>
                <th style={{ width: "1%" }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="text-center text-muted">
                    Memuat...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center text-muted">
                    Belum ada pengguna.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      {[u.first_name, u.last_name].filter(Boolean).join(" ") ||
                        "-"}
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span className="chip chip--low">
                        {u.role === "admin" ? "Admin" : "Anggota"}
                      </span>
                    </td>
                    <td>
                      {u.id !== currentUserId ? (
                        <button
                          type="button"
                          className="btn btn-xs btn-outline-danger"
                          onClick={() => handleDelete(u)}
                        >
                          Hapus
                        </button>
                      ) : (
                        <span className="text-muted" style={{ fontSize: "12px" }}>
                          Anda
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ModalFrame
        open={modalOpen}
        title="Tambah Pengguna"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreate}>
          <div className="form-group">
            <label>Nama Depan</label>
            <input
              type="text"
              className="form-control"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Nama Belakang</label>
            <input
              type="text"
              className="form-control"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              className="form-control"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Kata Sandi</label>
            <input
              type="password"
              className="form-control"
              required
              minLength={8}
              placeholder="Minimal 8 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Peran</label>
            <select
              className="form-control"
              value={role}
              onChange={(e) =>
                setRole(e.target.value === "admin" ? "admin" : "members")
              }
            >
              <option value="members">Anggota</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="d-flex justify-content-end" style={{ gap: "8px" }}>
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
        </form>
      </ModalFrame>
    </AppShell>
  );
}
