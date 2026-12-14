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

  const [{ data: groups }, { data: projects, error }, { data: progresses }] =
    await Promise.all([
      supabase
        .from("project_groups")
        .select("id, name, created_at, updated_at")
        .order("name", { ascending: true }),
      supabase
        .from("projects")
        .select(
          "id, group_id, name, description, domain, directory_path, color, created_at, updated_at"
        )
        .order("name", { ascending: true }),
      supabase.from("progresses").select("id, project_id"),
    ]);

  if (error) {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal memuat proyek." },
      { status: 500 }
    );
  }

  const groupMap = new Map<number, string>();
  for (const g of groups || []) {
    groupMap.set(g.id, g.name);
  }

  const progressCountMap = new Map<number, number>();
  for (const p of progresses || []) {
    progressCountMap.set(
      p.project_id,
      (progressCountMap.get(p.project_id) || 0) + 1
    );
  }

  const rows = (projects || []).map((p) => ({
    ...p,
    group_name: groupMap.get(p.group_id) || "-",
    progress_count: progressCountMap.get(p.id) || 0,
  }));

  return NextResponse.json({
    status: "sukses",
    data: rows,
    groups: groups || [],
  });
}

function validateProjectPayload(body: Record<string, unknown>) {
  const name = String(body.name ?? "").trim();
  const group_id = parseInt(String(body.id_group ?? body.group_id ?? "0"), 10);
  const domain = String(body.domain ?? "").trim();
  const directory_path = String(body.directory_path ?? "").trim();
  const color = String(body.color ?? "").trim();
  const description = String(body.description ?? "").trim();

  if (!name) return { error: "Nama proyek wajib diisi." };
  if (name.length < 3) return { error: "Nama proyek minimal 3 karakter." };
  if (name.length > 150) return { error: "Nama proyek maksimal 150 karakter." };
  if (!group_id || Number.isNaN(group_id)) return { error: "Grup tidak valid." };
  if (!domain) return { error: "Domain wajib diisi." };
  if (domain.length > 255) return { error: "Domain maksimal 255 karakter." };
  if (!directory_path) return { error: "Direktori wajib diisi." };
  if (directory_path.length > 255)
    return { error: "Direktori maksimal 255 karakter." };
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) return { error: "Warna tidak valid." };
  if (description.length > 1000)
    return { error: "Deskripsi maksimal 1000 karakter." };

  return {
    data: {
      name,
      group_id,
      domain,
      directory_path,
      color: color.toUpperCase(),
      description: description || null,
    },
  };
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
  const parsed = validateProjectPayload(body);
  if ("error" in parsed) {
    return NextResponse.json(
      { status: "gagal", pesan: parsed.error },
      { status: 400 }
    );
  }

  const { data: grp, error: grpError } = await supabase
    .from("project_groups")
    .select("id")
    .eq("id", parsed.data.group_id)
    .maybeSingle();

  if (grpError) {
    return NextResponse.json(
      { status: "gagal", pesan: `Gagal memeriksa grup: ${grpError.message}` },
      { status: 500 }
    );
  }

  if (!grp) {
    return NextResponse.json(
      { status: "gagal", pesan: "Grup tidak valid." },
      { status: 400 }
    );
  }

  const { error } = await supabase.from("projects").insert(parsed.data);
  if (error) {
    return NextResponse.json(
      { status: "gagal", pesan: `Gagal menambahkan proyek: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "sukses",
    pesan: "Proyek berhasil ditambahkan.",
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
  if (!id) {
    return NextResponse.json(
      { status: "gagal", pesan: "Proyek tidak ditemukan." },
      { status: 400 }
    );
  }

  const parsed = validateProjectPayload(body);
  if ("error" in parsed) {
    return NextResponse.json(
      { status: "gagal", pesan: parsed.error },
      { status: 400 }
    );
  }

  const { data: grp } = await supabase
    .from("project_groups")
    .select("id")
    .eq("id", parsed.data.group_id)
    .maybeSingle();

  if (!grp) {
    return NextResponse.json(
      { status: "gagal", pesan: "Grup tidak valid." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("projects")
    .update(parsed.data)
    .eq("id", id);

  if (error) {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal memperbarui proyek" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "sukses",
    pesan: "Proyek berhasil diperbarui.",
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
      { status: "gagal", pesan: "Proyek tidak ditemukan." },
      { status: 400 }
    );
  }

  const { count } = await supabase
    .from("progresses")
    .select("id", { count: "exact", head: true })
    .eq("project_id", id);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      {
        status: "gagal",
        pesan: "Proyek tidak bisa dihapus karena masih memiliki progres.",
      },
      { status: 400 }
    );
  }

  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal menghapus proyek" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "sukses",
    pesan: "Proyek berhasil dihapus.",
  });
}
