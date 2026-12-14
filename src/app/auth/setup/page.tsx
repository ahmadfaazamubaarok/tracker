"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function SetupPage() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Kata Sandi minimal 8 karakter.");
      return;
    }
    if (password !== passwordConfirm) {
      setError("Konfirmasi Kata Sandi tidak sama dengan Kata Sandi.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim(),
          password,
        }),
      });
      const json = await res.json();
      if (!res.ok || json.status !== "sukses") {
        setError(json.pesan || "Gagal membuat akun admin.");
        setLoading(false);
        return;
      }
      router.push("/auth/login");
    } catch {
      setError("Terjadi error di server.");
      setLoading(false);
    }
  };

  return (
    <main className="auth-shell">
      <div className="auth-card">
        <Link href="/" className="auth-brand">
          <img src="/assets/img/logo.svg" alt="" />
          Project Tracker
        </Link>
        <p className="auth-card__subtitle">
          Belum ada pengguna terdaftar. Buat akun admin pertama.
        </p>

        {error && <div className="auth-alert auth-alert--error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="first_name">Nama Depan</label>
            <input
              id="first_name"
              type="text"
              name="first_name"
              className="form-control"
              required
              autoFocus
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Misal: Budi"
              maxLength={50}
            />
          </div>
          <div className="form-group">
            <label htmlFor="last_name">Nama Belakang</label>
            <input
              id="last_name"
              type="text"
              name="last_name"
              className="form-control"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Misal: Santoso"
              maxLength={50}
            />
          </div>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              name="email"
              className="form-control"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@domain.com"
              maxLength={100}
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Kata Sandi</label>
            <input
              id="password"
              type="password"
              name="password"
              className="form-control"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
            />
          </div>
          <div className="form-group">
            <label htmlFor="password_confirm">Konfirmasi Kata Sandi</label>
            <input
              id="password_confirm"
              type="password"
              name="password_confirm"
              className="form-control"
              required
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              placeholder="Ulangi kata sandi"
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary w-100 mt-2"
            disabled={loading}
          >
            {loading ? "Memproses..." : "Buat Akun Admin"}
          </button>
        </form>

        <div className="auth-card__footer">
          Sudah punya akun? <Link href="/auth/login">Masuk</Link>
        </div>
      </div>
    </main>
  );
}
