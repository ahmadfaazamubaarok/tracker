import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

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
  const id = parseInt(String(body.id ?? "0"), 10);
  const action = body.action === "restore" ? "restore" : "archive";

  if (!id) {
    return NextResponse.json(
      { status: "gagal", pesan: "Progres tidak ditemukan." },
      { status: 400 }
    );
  }

  const { data: item } = await supabase
    .from("progresses")
    .select("id, status, archived")
    .eq("id", id)
    .maybeSingle();

  if (!item) {
    return NextResponse.json(
      { status: "gagal", pesan: "Progres tidak ditemukan." },
      { status: 400 }
    );
  }

  if (action === "archive") {
    if (item.status !== "done") {
      return NextResponse.json(
        {
          status: "gagal",
          pesan: "Hanya progres di kolom Selesai yang bisa diarsipkan.",
        },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("progresses")
      .update({ archived: true, archived_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      return NextResponse.json(
        { status: "gagal", pesan: "Gagal mengarsipkan progres." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      status: "sukses",
      pesan: "Progres berhasil diarsipkan.",
    });
  } else {
    if (!item.archived) {
      return NextResponse.json(
        { status: "gagal", pesan: "Progres ini tidak sedang diarsipkan." },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("progresses")
      .update({ archived: false, archived_at: null })
      .eq("id", id);

    if (error) {
      return NextResponse.json(
        { status: "gagal", pesan: "Gagal memulihkan progres." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      status: "sukses",
      pesan: "Progres berhasil dipulihkan.",
    });
  }
}
