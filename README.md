# Project Tracker (Next.js + Supabase + Vercel)

Aplikasi kanban **Project Tracker** dengan UI/UX identik dari versi CodeIgniter 3, dibangun ulang menggunakan **Next.js (App Router)** dan **Supabase** agar siap dideploy langsung ke **Vercel** melalui GitHub.

## 1. Setup Supabase

1. Buat project baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor**, lalu jalankan isi file `supabase/migrations/0001_init.sql`.
3. Ambil credential dari **Project Settings → API**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (khusus server route `/api/auth/setup` dan `/api/auth/users`)

## 2. Menjalankan Secara Lokal

```bash
cp .env.example .env.local
# isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
npm install
npm run dev
```

Buka `http://localhost:3000/auth/setup` untuk membuat akun admin pertama, lalu login di `/auth/login`.

## 3. Deploy ke Vercel via GitHub

1. Push repository ini ke GitHub.
2. Buka [Vercel](https://vercel.com) → **Add New Project** → pilih repository GitHub.
3. Masukkan Environment Variables yang sama (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, dan opsional `NEXT_PUBLIC_SITE_URL`).
4. Klik **Deploy**.
5. Di Supabase Dashboard → **Authentication → URL Configuration**, tambahkan domain Vercel Anda ke **Site URL** dan **Redirect URLs** (`https://domain-anda.vercel.app/auth/reset_password`).
