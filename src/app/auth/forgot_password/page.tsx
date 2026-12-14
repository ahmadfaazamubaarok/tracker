"use client";

import React, { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [identity, setIdentity] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/reset_password`;
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
      identity.trim(),
      { redirectTo }
    );

    setLoading(false);
    if (resetErr) {
      setError(resetErr.message);
      return;
    }
    setSuccess(
      "Permintaan reset kata sandi telah dikirim ke email Anda jika terdaftar."
    );
  };

  return (
    <main className="auth-shell">
      <div className="auth-card">
        <Link href="/" className="auth-brand">
          <img src="/assets/img/logo.svg" alt="" />
          Project Tracker
        </Link>
        <p className="auth-card__subtitle">
          Masukkan email akun Anda untuk reset kata sandi.
        </p>

        {error && <div className="auth-alert auth-alert--error">{error}</div>}
        {success && (
          <div className="auth-alert auth-alert--success">{success}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="identity">Email</label>
            <input
              id="identity"
              type="email"
              name="identity"
              className="form-control"
              required
              autoFocus
              value={identity}
              onChange={(e) => setIdentity(e.target.value)}
              placeholder="nama@domain.com"
              maxLength={100}
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary w-100 mt-2"
            disabled={loading}
          >
            {loading ? "Mengirim..." : "Kirim Permintaan Reset"}
          </button>
        </form>

        <div className="auth-card__footer">
          <Link href="/auth/login">&larr; Kembali ke login</Link>
        </div>
      </div>
    </main>
  );
}
