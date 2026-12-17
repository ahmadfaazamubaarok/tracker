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

  const [groupsRes, projectsRes, progressesRes, subProgressesRes] =
    await Promise.all([
      supabase
        .from("project_groups")
        .select("id, name, created_at, updated_at")
        .order("id", { ascending: true }),
      supabase
        .from("projects")
        .select(
          "id, group_id, name, description, domain, directory_path, color, created_at, updated_at"
        )
        .order("id", { ascending: true }),
      supabase
        .from("progresses")
        .select(
          "id, project_id, name, description, notes, deadline, priority, status, position, archived, archived_at, created_at, updated_at"
        )
        .order("id", { ascending: true }),
      supabase
        .from("sub_progresses")
        .select("id, progress_id, name, status, position, created_at, updated_at")
        .order("id", { ascending: true }),
    ]);

  const firstError =
    groupsRes.error ||
    projectsRes.error ||
    progressesRes.error ||
    subProgressesRes.error;

  if (firstError) {
    return NextResponse.json(
      {
        status: "gagal",
        pesan: `Gagal mengekspor data: ${firstError.message}`,
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "sukses",
    backup: {
      version: 1,
      exported_at: new Date().toISOString(),
      data: {
        project_groups: groupsRes.data || [],
        projects: projectsRes.data || [],
        progresses: progressesRes.data || [],
        sub_progresses: subProgressesRes.data || [],
      },
    },
  });
}
