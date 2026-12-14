import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { ProgressStatus, SubProgress } from "@/types/tracker";

export async function GET(request: Request) {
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

  const { searchParams } = new URL(request.url);
  const idProgress = parseInt(searchParams.get("id_progress") || "0", 10);

  if (!idProgress) {
    return NextResponse.json(
      { status: "gagal", pesan: "Progres tidak ditemukan." },
      { status: 400 }
    );
  }

  const { data: subs, error } = await supabase
    .from("sub_progresses")
    .select("id, progress_id, name, status, position")
    .eq("progress_id", idProgress)
    .order("position", { ascending: true })
    .order("id", { ascending: true });

  if (error) {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal memuat sub tugas." },
      { status: 500 }
    );
  }

  const grouped: Record<ProgressStatus, SubProgress[]> = {
    pending: [],
    wip: [],
    done: [],
  };

  for (const s of subs || []) {
    if (s.status === "wip") grouped.wip.push(s);
    else if (s.status === "done") grouped.done.push(s);
    else grouped.pending.push(s);
  }

  return NextResponse.json({ status: "sukses", data: grouped });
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
  const progress_id = parseInt(String(body.id_progress ?? "0"), 10);
  const name = String(body.name ?? "").trim();

  if (!progress_id) {
    return NextResponse.json(
      { status: "gagal", pesan: "Progres tidak ditemukan." },
      { status: 400 }
    );
  }
  if (!name) {
    return NextResponse.json(
      { status: "gagal", pesan: "Nama sub tugas wajib diisi." },
      { status: 400 }
    );
  }
  if (name.length < 3) {
    return NextResponse.json(
      { status: "gagal", pesan: "Nama sub tugas minimal 3 karakter." },
      { status: 400 }
    );
  }
  if (name.length > 150) {
    return NextResponse.json(
      { status: "gagal", pesan: "Nama sub tugas maksimal 150 karakter." },
      { status: 400 }
    );
  }

  const { data: maxRow } = await supabase
    .from("sub_progresses")
    .select("position")
    .eq("progress_id", progress_id)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextPos = maxRow ? maxRow.position + 1 : 1;

  const { error } = await supabase.from("sub_progresses").insert({
    progress_id,
    name,
    status: "pending",
    position: nextPos,
  });

  if (error) {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal menambahkan sub tugas." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "sukses",
    pesan: "Sub tugas berhasil ditambahkan.",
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
      { status: "gagal", pesan: "Sub tugas tidak ditemukan." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("sub_progresses")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal menghapus sub tugas." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "sukses",
    pesan: "Sub tugas berhasil dihapus.",
  });
}
