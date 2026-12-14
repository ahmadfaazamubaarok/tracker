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
  const status = String(body.status ?? "");
  const order: number[] = Array.isArray(body.order)
    ? body.order.map((x: unknown) => parseInt(String(x), 10)).filter((n: number) => n > 0)
    : [];

  if (!["pending", "wip", "done"].includes(status)) {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal menyimpan posisi. Coba lagi." },
      { status: 400 }
    );
  }

  const results = await Promise.all(
    order.map((id, i) =>
      supabase
        .from("progresses")
        .update({ status, position: i })
        .eq("id", id)
        .eq("archived", false)
    )
  );

  if (results.some((r) => r.error)) {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal menyimpan posisi. Coba lagi." },
      { status: 500 }
    );
  }

  return NextResponse.json({ status: "sukses", pesan: "" });
}
