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
  const notes = String(body.notes ?? "");

  if (!id) {
    return NextResponse.json(
      { status: "gagal", pesan: "Progres tidak ditemukan." },
      { status: 400 }
    );
  }

  if (notes.length > 2000) {
    return NextResponse.json(
      { status: "gagal", pesan: "Catatan maksimal 2000 karakter." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("progresses")
    .update({ notes: notes.trim() })
    .eq("id", id);

  if (error) {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal menyimpan catatan." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "sukses",
    pesan: "Catatan berhasil disimpan.",
  });
}
