import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const first_name = String(body.first_name ?? "").trim();
    const last_name = String(body.last_name ?? "").trim();
    const email = String(body.email ?? "").trim();
    const password = String(body.password ?? "");

    if (!first_name || !last_name || !email || password.length < 8) {
      return NextResponse.json(
        { status: "gagal", pesan: "Semua field wajib diisi dan kata sandi minimal 8 karakter." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: existing, error: listErr } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1,
    });

    if (listErr) {
      return NextResponse.json(
        { status: "gagal", pesan: `Gagal memeriksa pengguna terdaftar: ${listErr.message}` },
        { status: 500 }
      );
    }

    if (existing.users.length > 0) {
      return NextResponse.json(
        { status: "gagal", pesan: "Pengguna sudah terdaftar. Silakan login." },
        { status: 400 }
      );
    }

    const { error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { first_name, last_name, role: "admin" },
      app_metadata: { role: "admin" },
    });

    if (createErr) {
      return NextResponse.json(
        { status: "gagal", pesan: createErr.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      status: "sukses",
      pesan: "Akun admin berhasil dibuat. Silakan login.",
    });
  } catch {
    return NextResponse.json(
      { status: "gagal", pesan: "Terjadi error di server." },
      { status: 500 }
    );
  }
}
