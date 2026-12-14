import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { status: "gagal", pesan: "Sesi berakhir." },
      { status: 401 }
    );
  }

  const { data: groups, error } = await supabase
    .from("project_groups")
    .select("id, name, created_at, updated_at")
    .order("name", { ascending: true });

  if (error) {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal memuat grup." },
      { status: 500 }
    );
  }

  const { data: projects } = await supabase
    .from("projects")
    .select("id, group_id");

  const countMap = new Map<number, number>();
  for (const p of projects || []) {
    countMap.set(p.group_id, (countMap.get(p.group_id) || 0) + 1);
  }

  const rows = (groups || []).map((g) => ({
    ...g,
    project_count: countMap.get(g.id) || 0,
  }));

  return NextResponse.json({ status: "sukses", data: rows });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { status: "gagal", pesan: "Sesi berakhir." },
      { status: 401 }
    );
  }

  const body = await request.json();
  const name = String(body.name ?? "").trim();

  if (!name) {
    return NextResponse.json(
      { status: "gagal", pesan: "Nama grup wajib diisi." },
      { status: 400 }
    );
  }
  if (name.length < 3) {
    return NextResponse.json(
      { status: "gagal", pesan: "Nama grup minimal 3 karakter." },
      { status: 400 }
    );
  }
  if (name.length > 150) {
    return NextResponse.json(
      { status: "gagal", pesan: "Nama grup maksimal 150 karakter." },
      { status: 400 }
    );
  }

  const { data: existing } = await supabase
    .from("project_groups")
    .select("id, name");

  const dup = (existing || []).some(
    (g) => g.name.toLowerCase() === name.toLowerCase()
  );
  if (dup) {
    return NextResponse.json(
      { status: "gagal", pesan: "Nama grup sudah dipakai." },
      { status: 400 }
    );
  }

  const { error } = await supabase.from("project_groups").insert({ name });
  if (error) {
    return NextResponse.json(
      { status: "gagal", pesan: `Gagal menambahkan grup: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "sukses",
    pesan: "Grup berhasil ditambahkan.",
  });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { status: "gagal", pesan: "Sesi berakhir." },
      { status: 401 }
    );
  }

  const body = await request.json();
  const id = parseInt(String(body.id ?? "0"), 10);
  const name = String(body.name ?? "").trim();

  if (!id) {
    return NextResponse.json(
      { status: "gagal", pesan: "Grup tidak ditemukan." },
      { status: 400 }
    );
  }
  if (!name) {
    return NextResponse.json(
      { status: "gagal", pesan: "Nama grup wajib diisi." },
      { status: 400 }
    );
  }
  if (name.length < 3) {
    return NextResponse.json(
      { status: "gagal", pesan: "Nama grup minimal 3 karakter." },
      { status: 400 }
    );
  }
  if (name.length > 150) {
    return NextResponse.json(
      { status: "gagal", pesan: "Nama grup maksimal 150 karakter." },
      { status: 400 }
    );
  }

  const { data: existing } = await supabase
    .from("project_groups")
    .select("id, name");

  const dup = (existing || []).some(
    (g) => g.id !== id && g.name.toLowerCase() === name.toLowerCase()
  );
  if (dup) {
    return NextResponse.json(
      { status: "gagal", pesan: "Nama grup sudah dipakai." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("project_groups")
    .update({ name })
    .eq("id", id);

  if (error) {
    return NextResponse.json(
      { status: "gagal", pesan: `Gagal memperbarui grup: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "sukses",
    pesan: "Grup berhasil diperbarui.",
  });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { status: "gagal", pesan: "Sesi berakhir." },
      { status: 401 }
    );
  }

  const body = await request.json();
  const id = parseInt(String(body.id ?? "0"), 10);

  if (!id) {
    return NextResponse.json(
      { status: "gagal", pesan: "Grup tidak ditemukan." },
      { status: 400 }
    );
  }

  const { count } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true })
    .eq("group_id", id);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      {
        status: "gagal",
        pesan: "Grup tidak bisa dihapus karena masih memiliki proyek.",
      },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("project_groups")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json(
      { status: "gagal", pesan: `Gagal menghapus grup: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "sukses",
    pesan: "Grup berhasil dihapus.",
  });
}
