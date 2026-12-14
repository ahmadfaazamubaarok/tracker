"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [newConfirm, setNewConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUserEmail(data.user.email ?? "");
        setIsAdmin(
          data.user.app_metadata?.role === "admin" ||
            data.user.user_metadata?.role === "admin"
        );
      }
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (newPass.length < 8) {
      setError("Kata Sandi Baru minimal 8 karakter.");
      return;
    }
    if (newPass !== newConfirm) {
      setError("Konfirmasi Kata Sandi Baru tidak sama.");
      return;
    }

    setLoading(true);
    const supabase = createClient();

    // Verify old password
    const { error: verifyErr } = await supabase.auth.signInWithPassword({
      email: userEmail,
      password: oldPass,
    });
    if (verifyErr) {
      setError("Kata sandi lama tidak sesuai.");
      setLoading(false);
      return;
    }

    const { error: updateErr } = await supabase.auth.updateUser({
      password: newPass,
    });
    if (updateErr) {
      setError(updateErr.message);
      setLoading(false);
      return;
    }

    await supabase.auth.signOut();
    router.push("/auth/login");
  };

  return (
    <AppShell navbar="change_password" userEmail={userEmail} isAdmin={isAdmin}>
      <div className="page-head">
        <h3 className="page-head__title">Ubah Kata Sandi</h3>
      </div>
      <div className="card" style={{ maxWidth: "560px" }}>
        <div className="card-body">
          {error && <div className="alert alert-danger">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="old">Kata Sandi Lama</label>
              <input
                id="old"
                type="password"
                name="old"
                className="form-control"
                required
                autoFocus
                value={oldPass}
                onChange={(e) => setOldPass(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="new">Kata Sandi Baru</label>
              <input
                id="new"
                type="password"
                name="new"
                className="form-control"
                required
                placeholder="Minimal 8 karakter"
                minLength={8}
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="new_confirm">Konfirmasi Kata Sandi Baru</label>
              <input
                id="new_confirm"
                type="password"
                name="new_confirm"
                className="form-control"
                required
                placeholder="Ulangi kata sandi baru"
                minLength={8}
                value={newConfirm}
                onChange={(e) => setNewConfirm(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary w-100 mt-2"
              disabled={loading}
            >
              {loading ? "Menyimpan..." : "Simpan"}
            </button>
          </form>

          <p className="text-muted mt-3 mb-0" style={{ fontSize: ".85rem" }}>
            Setelah kata sandi diubah, Anda akan diminta login ulang.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
