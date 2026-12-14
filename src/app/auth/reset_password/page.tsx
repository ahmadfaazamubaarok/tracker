"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (newPassword.length < 8) {
      setError("Kata Sandi Baru minimal 8 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Konfirmasi Kata Sandi tidak sama.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error: updateErr } = await supabase.auth.updateUser({
      password: newPassword,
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
    <main className="auth-shell">
      <div className="auth-card">
        <Link href="/" className="auth-brand">
          <img src="/assets/img/logo.svg" alt="" />
          Project Tracker
        </Link>
        <p className="auth-card__subtitle">Atur ulang kata sandi akun Anda.</p>

        {error && <div className="auth-alert auth-alert--error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="new_password">Kata Sandi Baru</label>
            <input
              id="new_password"
              type="password"
              className="form-control"
              required
              autoFocus
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
            />
          </div>
          <div className="form-group">
            <label htmlFor="confirm_password">Konfirmasi Kata Sandi Baru</label>
            <input
              id="confirm_password"
              type="password"
              className="form-control"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi kata sandi baru"
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary w-100 mt-2"
            disabled={loading}
          >
            {loading ? "Menyimpan..." : "Simpan Kata Sandi"}
          </button>
        </form>

        <div className="auth-card__footer">
          <Link href="/auth/login">&larr; Kembali ke login</Link>
        </div>
      </div>
    </main>
  );
}
