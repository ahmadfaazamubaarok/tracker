import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.isAdmin) {
    return NextResponse.json(
      { status: "gagal", pesan: "Akses ditolak." },
      { status: 403 }
    );
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.listUsers();
    if (error) {
      return NextResponse.json(
        { status: "gagal", pesan: error.message },
        { status: 500 }
      );
    }

    const users = data.users.map((u) => ({
      id: u.id,
      email: u.email ?? "",
      first_name: String(u.user_metadata?.first_name ?? ""),
      last_name: String(u.user_metadata?.last_name ?? ""),
      role:
        u.app_metadata?.role === "admin" || u.user_metadata?.role === "admin"
          ? "admin"
          : "members",
      active: !u.banned_until,
    }));

    return NextResponse.json({ status: "sukses", data: users });
  } catch {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal memuat pengguna." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.isAdmin) {
    return NextResponse.json(
      { status: "gagal", pesan: "Akses ditolak." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const first_name = String(body.first_name ?? "").trim();
    const last_name = String(body.last_name ?? "").trim();
    const email = String(body.email ?? "").trim();
    const password = String(body.password ?? "");
    const role = body.role === "admin" ? "admin" : "members";

    if (!first_name || !last_name || !email || password.length < 8) {
      return NextResponse.json(
        {
          status: "gagal",
          pesan: "Semua field wajib diisi dan kata sandi minimal 8 karakter.",
        },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { first_name, last_name, role },
      app_metadata: { role },
    });

    if (error) {
      return NextResponse.json(
        { status: "gagal", pesan: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      status: "sukses",
      pesan: "Pengguna berhasil ditambahkan.",
    });
  } catch {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal menambahkan pengguna." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.isAdmin) {
    return NextResponse.json(
      { status: "gagal", pesan: "Akses ditolak." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const id = String(body.id ?? "");
    if (!id || id === ctx.userId) {
      return NextResponse.json(
        { status: "gagal", pesan: "Tidak dapat menghapus akun sendiri." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) {
      return NextResponse.json(
        { status: "gagal", pesan: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      status: "sukses",
      pesan: "Pengguna berhasil dihapus.",
    });
  } catch {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal menghapus pengguna." },
      { status: 500 }
    );
  }
}
