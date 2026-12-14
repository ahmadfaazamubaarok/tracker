"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function LoginContent() {
  const searchParams = useSearchParams();
  const errorParam = searchParams.get("error");
  const initialError =
    errorParam === "unauthorized"
      ? "Akses ditolak. Hanya akun ahmadfaazamubaarok26@gmail.com yang diizinkan."
      : errorParam === "oauth"
      ? "Gagal masuk dengan Google. Silakan coba lagi."
      : "";
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setError("");
    setLoading(true);

    const supabase = createClient();
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (oauthError) {
      setError("Gagal memulai login Google: " + oauthError.message);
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
        <p className="auth-card__subtitle">Masuk untuk melanjutkan ke board.</p>

        {error && <div className="auth-alert auth-alert--error">{error}</div>}

        <button
          type="button"
          className="btn btn-primary w-100 mt-2 d-flex align-items-center justify-content-center"
          style={{ gap: "10px" }}
          onClick={handleGoogleLogin}
          disabled={loading}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            aria-hidden="true"
            style={{ flexShrink: 0 }}
          >
            <path
              fill="#ffffff"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
            />
          </svg>
          <span>{loading ? "Mengalihkan ke Google..." : "Masuk dengan Google"}</span>
        </button>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="auth-shell">
          <div className="auth-card">
            <p className="auth-card__subtitle mb-0">Memuat...</p>
          </div>
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
