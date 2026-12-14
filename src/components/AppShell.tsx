"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export type NavKey = "board" | "project" | "group" | "archive" | "auth" | "change_password" | "";

interface AppShellProps {
  navbar: NavKey;
  userEmail: string;
  isAdmin: boolean;
  children: React.ReactNode;
}

export function AppShell({ navbar, userEmail, isAdmin, children }: AppShellProps) {
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileSettingOpen, setMobileSettingOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.body.className = navbar ? `page-${navbar}` : "page-default";
  }, [navbar]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
    router.refresh();
  };

  return (
    <>
      <header className="topnav">
        <nav className="navtrack" aria-label="Navigasi utama">
          <Link href="/" className="navtrack__brand">
            <img src="/assets/img/logo.svg" alt="" className="navtrack__logo" />
            Project Tracker
          </Link>
          <div className="navtrack__links">
            <Link href="/" className={`navtrack__link ${navbar === "board" ? "is-active" : ""}`}>
              Board
            </Link>
            <Link href="/project" className={`navtrack__link ${navbar === "project" ? "is-active" : ""}`}>
              Proyek
            </Link>
            <Link href="/group" className={`navtrack__link ${navbar === "group" ? "is-active" : ""}`}>
              Grup
            </Link>
            <Link href="/archive" className={`navtrack__link ${navbar === "archive" ? "is-active" : ""}`}>
              Arsip
            </Link>
            <div className={`dropdown ${dropdownOpen ? "show" : ""}`} ref={dropdownRef}>
              <a
                href="javascript:;"
                id="navmenu-akun"
                className={`navtrack__link navtrack__gear ${
                  navbar === "auth" || navbar === "change_password" ? "is-active" : ""
                }`}
                aria-haspopup="true"
                aria-expanded={dropdownOpen}
                aria-label="Menu akun"
                title="Menu akun"
                onClick={(e) => {
                  e.preventDefault();
                  setDropdownOpen((prev) => !prev);
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="3"></circle>
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                </svg>
              </a>
              <div
                className={`dropdown-menu dropdown-menu-right ${dropdownOpen ? "show" : ""}`}
                aria-labelledby="navmenu-akun"
              >
                <h6
                  className="dropdown-header text-truncate"
                  style={{ maxWidth: "220px" }}
                  title={userEmail || "Akun"}
                >
                  {userEmail || "Akun"}
                </h6>
                {isAdmin && (
                  <Link
                    className={`dropdown-item ${navbar === "auth" ? "active" : ""}`}
                    href="/auth"
                    onClick={() => setDropdownOpen(false)}
                  >
                    Pengguna
                  </Link>
                )}
                <Link
                  className={`dropdown-item ${navbar === "change_password" ? "active" : ""}`}
                  href="/auth/change_password"
                  onClick={() => setDropdownOpen(false)}
                >
                  Ubah Kata Sandi
                </Link>
                <div className="dropdown-divider"></div>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={handleLogout}
                >
                  Keluar
                </button>
              </div>
            </div>
          </div>
        </nav>
      </header>

      <main className="app-shell">
        <div className="container app-container">
          {/* Navigasi Bawah Mobile (<= 768px) */}
          <nav className="mobile-bottom-nav" aria-label="Navigasi bawah mobile">
            <Link
              href="/"
              className={`mobile-bottom-nav__item ${navbar === "board" ? "is-active" : ""}`}
            >
              <span className="mobile-bottom-nav__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="5" height="18" rx="1" />
                  <rect x="10" y="3" width="5" height="12" rx="1" />
                  <rect x="17" y="3" width="5" height="8" rx="1" />
                </svg>
              </span>
              <span className="mobile-bottom-nav__label">Board</span>
            </Link>
            <Link
              href="/project"
              className={`mobile-bottom-nav__item ${navbar === "project" ? "is-active" : ""}`}
            >
              <span className="mobile-bottom-nav__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                </svg>
              </span>
              <span className="mobile-bottom-nav__label">Proyek</span>
            </Link>
            <Link
              href="/group"
              className={`mobile-bottom-nav__item ${navbar === "group" ? "is-active" : ""}`}
            >
              <span className="mobile-bottom-nav__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 2 7 12 12 22 7 12 2" />
                  <polyline points="2 17 12 22 22 17" />
                  <polyline points="2 12 12 17 22 12" />
                </svg>
              </span>
              <span className="mobile-bottom-nav__label">Grup</span>
            </Link>
            <Link
              href="/archive"
              className={`mobile-bottom-nav__item ${navbar === "archive" ? "is-active" : ""}`}
            >
              <span className="mobile-bottom-nav__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="21 8 21 21 3 21 3 8" />
                  <rect x="1" y="3" width="22" height="5" />
                  <line x1="10" y1="12" x2="14" y2="12" />
                </svg>
              </span>
              <span className="mobile-bottom-nav__label">Arsip</span>
            </Link>
            <button
              type="button"
              className={`mobile-bottom-nav__item ${
                navbar === "auth" || navbar === "change_password" ? "is-active" : ""
              }`}
              style={{ background: "transparent", border: 0 }}
              onClick={() => setMobileSettingOpen(true)}
            >
              <span className="mobile-bottom-nav__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3"></circle>
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                </svg>
              </span>
              <span className="mobile-bottom-nav__label">Setting</span>
            </button>
          </nav>

          {/* Modal Pengaturan Akun untuk Mobile */}
          {mobileSettingOpen && (
            <>
              <div className="modal-backdrop fade show" />
              <div
                id="modal_setting"
                className="modal fade show"
                tabIndex={-1}
                role="dialog"
                aria-label="Pengaturan Akun"
                style={{ display: "block" }}
                onClick={() => setMobileSettingOpen(false)}
              >
                <div
                  className="modal-dialog modal-dialog-centered modal-sm"
                  role="document"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="modal-content">
                    <div className="modal-header">
                      <h5 className="modal-title">Pengaturan Akun</h5>
                      <button
                        type="button"
                        className="close"
                        aria-label="Close"
                        onClick={() => setMobileSettingOpen(false)}
                      >
                        <span>&times;</span>
                      </button>
                    </div>
                    <div className="modal-body p-0">
                      <div className="p-3 border-bottom">
                        <small className="text-muted d-block" style={{ fontSize: "11px" }}>
                          Akun terhubung
                        </small>
                        <strong className="text-truncate d-block" style={{ fontSize: "14px" }}>
                          {userEmail || "Akun"}
                        </strong>
                      </div>
                      <div className="list-group list-group-flush">
                        {isAdmin && (
                          <Link
                            href="/auth"
                            className={`list-group-item list-group-item-action ${
                              navbar === "auth" ? "active" : ""
                            }`}
                            onClick={() => setMobileSettingOpen(false)}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                              <circle cx="9" cy="7" r="4" />
                              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                            </svg>
                            <span>Pengguna</span>
                          </Link>
                        )}
                        <Link
                          href="/auth/change_password"
                          className={`list-group-item list-group-item-action ${
                            navbar === "change_password" ? "active" : ""
                          }`}
                          onClick={() => setMobileSettingOpen(false)}
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                          </svg>
                          <span>Ubah Kata Sandi</span>
                        </Link>
                        <button
                          type="button"
                          className="list-group-item list-group-item-action text-danger font-weight-bold"
                          onClick={handleLogout}
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                            <polyline points="16 17 21 12 16 7" />
                            <line x1="21" y1="12" x2="9" y2="12" />
                          </svg>
                          <span>Keluar</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {children}
        </div>
      </main>

      <footer className="app-footer">
        <div className="app-container">
          <span className="app-footer__text">Project Tracker V1</span>
        </div>
      </footer>
    </>
  );
}
