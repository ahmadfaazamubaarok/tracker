import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

interface RawGroup {
  id: number;
  name: string;
  created_at?: string | null;
  updated_at?: string | null;
}

interface RawProject {
  id: number;
  group_id: number;
  name: string;
  description?: string | null;
  domain?: string | null;
  directory_path?: string | null;
  color?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

interface RawProgress {
  id: number;
  project_id: number;
  name: string;
  description?: string | null;
  notes?: string | null;
  deadline: string;
  priority?: string | null;
  status?: string | null;
  position?: number | null;
  archived?: boolean | number | null;
  archived_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

interface RawSubProgress {
  id?: number;
  progress_id: number;
  name: string;
  status?: string | null;
  position?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
}

function normalizePriority(val: unknown): "low" | "medium" | "high" {
  const s = String(val || "").toLowerCase();
  if (s === "low" || s === "high") return s;
  return "medium";
}

function normalizeStatus(val: unknown): "pending" | "wip" | "done" {
  const s = String(val || "").toLowerCase();
  if (s === "wip" || s === "done") return s;
  return "pending";
}

function normalizeColor(val: unknown): string {
  const s = String(val || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toUpperCase();
  return "#3B82F6";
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

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { status: "gagal", pesan: "File JSON tidak valid." },
      { status: 400 }
    );
  }

  const payload =
    body.data && typeof body.data === "object"
      ? (body.data as Record<string, unknown>)
      : body;

  const rawGroups = Array.isArray(payload.project_groups)
    ? (payload.project_groups as RawGroup[])
    : null;
  const rawProjects = Array.isArray(payload.projects)
    ? (payload.projects as RawProject[])
    : null;
  const rawProgresses = Array.isArray(payload.progresses)
    ? (payload.progresses as RawProgress[])
    : null;
  const rawSubs = Array.isArray(payload.sub_progresses)
    ? (payload.sub_progresses as RawSubProgress[])
    : [];

  if (!rawGroups || !rawProjects || !rawProgresses) {
    return NextResponse.json(
      {
        status: "gagal",
        pesan:
          "Format JSON tidak sesuai. Pastikan berisi project_groups, projects, dan progresses.",
      },
      { status: 400 }
    );
  }

  // Hapus data lama secara berurutan dari child ke parent
  const delSub = await supabase.from("sub_progresses").delete().gt("id", 0);
  if (delSub.error) {
    return NextResponse.json(
      { status: "gagal", pesan: `Gagal membersihkan sub tugas: ${delSub.error.message}` },
      { status: 500 }
    );
  }
  const delProg = await supabase.from("progresses").delete().gt("id", 0);
  if (delProg.error) {
    return NextResponse.json(
      { status: "gagal", pesan: `Gagal membersihkan progres: ${delProg.error.message}` },
      { status: 500 }
    );
  }
  const delProj = await supabase.from("projects").delete().gt("id", 0);
  if (delProj.error) {
    return NextResponse.json(
      { status: "gagal", pesan: `Gagal membersihkan proyek: ${delProj.error.message}` },
      { status: 500 }
    );
  }
  const delGrp = await supabase.from("project_groups").delete().gt("id", 0);
  if (delGrp.error) {
    return NextResponse.json(
      { status: "gagal", pesan: `Gagal membersihkan grup: ${delGrp.error.message}` },
      { status: 500 }
    );
  }

  // 1. Insert project_groups & buat peta oldId -> newId
  const groupIdMap = new Map<number, number>();
  for (const g of rawGroups) {
    const { data, error } = await supabase
      .from("project_groups")
      .insert({
        name: String(g.name || "").trim() || "Grup",
        ...(g.created_at ? { created_at: g.created_at } : {}),
        ...(g.updated_at !== undefined ? { updated_at: g.updated_at } : {}),
      })
      .select("id")
      .single();

    if (error || !data) {
      return NextResponse.json(
        {
          status: "gagal",
          pesan: `Gagal memulihkan grup "${g.name}": ${error?.message || "unknown"}`,
        },
        { status: 500 }
      );
    }
    groupIdMap.set(Number(g.id), data.id);
  }

  // 2. Insert projects & buat peta oldId -> newId
  const projectIdMap = new Map<number, number>();
  for (const p of rawProjects) {
    const mappedGroupId = groupIdMap.get(Number(p.group_id));
    if (!mappedGroupId) continue;

    const { data, error } = await supabase
      .from("projects")
      .insert({
        group_id: mappedGroupId,
        name: String(p.name || "").trim() || "Proyek",
        description: p.description || null,
        domain: String(p.domain ?? "-").trim() || "-",
        directory_path: String(p.directory_path ?? "-").trim() || "-",
        color: normalizeColor(p.color),
        ...(p.created_at ? { created_at: p.created_at } : {}),
        ...(p.updated_at !== undefined ? { updated_at: p.updated_at } : {}),
      })
      .select("id")
      .single();

    if (error || !data) {
      return NextResponse.json(
        {
          status: "gagal",
          pesan: `Gagal memulihkan proyek "${p.name}": ${error?.message || "unknown"}`,
        },
        { status: 500 }
      );
    }
    projectIdMap.set(Number(p.id), data.id);
  }

  // 3. Insert progresses & buat peta oldId -> newId
  const progressIdMap = new Map<number, number>();
  for (const pr of rawProgresses) {
    const mappedProjectId = projectIdMap.get(Number(pr.project_id));
    if (!mappedProjectId) continue;

    const { data, error } = await supabase
      .from("progresses")
      .insert({
        project_id: mappedProjectId,
        name: String(pr.name || "").trim() || "Tugas",
        description: pr.description || null,
        notes: pr.notes || null,
        deadline: pr.deadline,
        priority: normalizePriority(pr.priority),
        status: normalizeStatus(pr.status),
        position: Number(pr.position ?? 0),
        archived: Boolean(pr.archived),
        archived_at: pr.archived_at || null,
        ...(pr.created_at ? { created_at: pr.created_at } : {}),
        ...(pr.updated_at !== undefined ? { updated_at: pr.updated_at } : {}),
      })
      .select("id")
      .single();

    if (error || !data) {
      return NextResponse.json(
        {
          status: "gagal",
          pesan: `Gagal memulihkan progres "${pr.name}": ${error?.message || "unknown"}`,
        },
        { status: 500 }
      );
    }
    progressIdMap.set(Number(pr.id), data.id);
  }

  // 4. Insert sub_progresses (batch per 100 baris agar cepat)
  const subRowsToInsert = rawSubs
    .map((s) => {
      const mappedProgressId = progressIdMap.get(Number(s.progress_id));
      if (!mappedProgressId) return null;
      return {
        progress_id: mappedProgressId,
        name: String(s.name || "").trim() || "Sub tugas",
        status: normalizeStatus(s.status),
        position: Number(s.position ?? 0),
        ...(s.created_at ? { created_at: s.created_at } : {}),
        ...(s.updated_at !== undefined ? { updated_at: s.updated_at } : {}),
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  if (subRowsToInsert.length > 0) {
    const chunkSize = 100;
    for (let i = 0; i < subRowsToInsert.length; i += chunkSize) {
      const chunk = subRowsToInsert.slice(i, i + chunkSize);
      const { error } = await supabase.from("sub_progresses").insert(chunk);
      if (error) {
        return NextResponse.json(
          {
            status: "gagal",
            pesan: `Gagal memulihkan sub tugas: ${error.message}`,
          },
          { status: 500 }
        );
      }
    }
  }

  return NextResponse.json({
    status: "sukses",
    pesan: `Restore berhasil (${groupIdMap.size} grup, ${projectIdMap.size} proyek, ${progressIdMap.size} progres, ${subRowsToInsert.length} sub tugas).`,
  });
}
