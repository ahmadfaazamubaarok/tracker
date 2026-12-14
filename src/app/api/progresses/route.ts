import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isOverdue, priorityLabel } from "@/lib/format";
import type { ProgressCard, ProgressStatus } from "@/types/tracker";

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
  const archivedParam = searchParams.get("archived");
  const isArchived = archivedParam === "1" || archivedParam === "true";
  const idGroup = parseInt(searchParams.get("id_group") || "0", 10) || 0;
  const idProject = parseInt(searchParams.get("id_project") || "0", 10) || 0;

  const [{ data: groups }, { data: projects }, { data: progresses, error }] =
    await Promise.all([
      supabase
        .from("project_groups")
        .select("id, name")
        .order("name", { ascending: true }),
      supabase
        .from("projects")
        .select("id, group_id, name, color")
        .order("name", { ascending: true }),
      supabase
        .from("progresses")
        .select(
          "id, project_id, name, description, notes, deadline, priority, status, position, archived, archived_at"
        )
        .eq("archived", isArchived)
        .order("position", { ascending: true })
        .order("id", { ascending: true }),
    ]);

  if (error) {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal memuat progres." },
      { status: 500 }
    );
  }

  const groupMap = new Map<number, string>();
  for (const g of groups || []) groupMap.set(g.id, g.name);

  const projectMap = new Map<
    number,
    { id: number; group_id: number; name: string; color: string; group_name: string }
  >();
  for (const p of projects || []) {
    projectMap.set(p.id, {
      ...p,
      group_name: groupMap.get(p.group_id) || "-",
    });
  }

  const filteredProgresses = (progresses || []).filter((item) => {
    const proj = projectMap.get(item.project_id);
    if (!proj) return false;
    if (idProject > 0 && item.project_id !== idProject) return false;
    if (idGroup > 0 && proj.group_id !== idGroup) return false;
    return true;
  });

  // Batch fetch subtasks
  const progressIds = filteredProgresses.map((p) => p.id);
  const subMap = new Map<
    number,
    {
      total: number;
      done: number;
      pending: string[];
      wip: string[];
      doneList: string[];
    }
  >();

  if (progressIds.length > 0) {
    const { data: subs } = await supabase
      .from("sub_progresses")
      .select("id, progress_id, name, status, position")
      .in("progress_id", progressIds)
      .order("position", { ascending: true })
      .order("id", { ascending: true });

    for (const s of subs || []) {
      const entry = subMap.get(s.progress_id) || {
        total: 0,
        done: 0,
        pending: [],
        wip: [],
        doneList: [],
      };
      entry.total += 1;
      if (s.status === "done") {
        entry.done += 1;
        entry.doneList.push(s.name);
      } else if (s.status === "wip") {
        entry.wip.push(s.name);
      } else {
        entry.pending.push(s.name);
      }
      subMap.set(s.progress_id, entry);
    }
  }

  const cards: ProgressCard[] = filteredProgresses.map((p) => {
    const proj = projectMap.get(p.project_id)!;
    const sub = subMap.get(p.id) || {
      total: 0,
      done: 0,
      pending: [],
      wip: [],
      doneList: [],
    };
    const rawNotes = (p.notes || "").trim();
    const notesTruncated = rawNotes.length > 20;
    const notesPreview = notesTruncated ? rawNotes.slice(0, 20) : rawNotes;

    return {
      id: p.id,
      project_id: p.project_id,
      name: p.name,
      description: p.description,
      notes: p.notes,
      deadline: p.deadline,
      terlambat: !p.archived && isOverdue(p.deadline, p.status),
      priority: p.priority,
      priority_label: priorityLabel(p.priority),
      status: p.status,
      position: p.position,
      archived: p.archived,
      archived_at: p.archived_at,
      project_name: proj.name,
      project_color: proj.color,
      group_id: proj.group_id,
      group_name: proj.group_name,
      subtask_total: sub.total,
      subtask_done: sub.done,
      notes_preview: notesPreview,
      notes_truncated: notesTruncated,
      subtasks: {
        pending: sub.pending.slice(0, 3),
        wip: sub.wip.slice(0, 3),
        done: sub.doneList.slice(0, 3),
      },
      subtask_hidden: {
        pending: Math.max(0, sub.pending.length - 3),
        wip: Math.max(0, sub.wip.length - 3),
        done: Math.max(0, sub.doneList.length - 3),
      },
    };
  });

  if (isArchived) {
    return NextResponse.json({
      status: "sukses",
      data: cards,
    });
  }

  const grouped: Record<ProgressStatus, ProgressCard[]> = {
    pending: [],
    wip: [],
    done: [],
  };
  for (const c of cards) {
    if (c.status === "wip") grouped.wip.push(c);
    else if (c.status === "done") grouped.done.push(c);
    else grouped.pending.push(c);
  }

  return NextResponse.json({
    status: "sukses",
    data: grouped,
    meta: {
      groupCount: (groups || []).length,
      projectCount: (projects || []).length,
      groups: groups || [],
      projects: (projects || []).map((pr) => ({
        ...pr,
        group_name: groupMap.get(pr.group_id) || "-",
      })),
    },
  });
}

function isValidDate(str: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function validateProgressPayload(body: Record<string, unknown>) {
  const name = String(body.name ?? "").trim();
  const project_id = parseInt(
    String(body.id_project ?? body.project_id ?? "0"),
    10
  );
  const deadline = String(body.deadline ?? "").trim();
  const priority = String(body.priority ?? "medium").trim();
  const description = String(body.description ?? "").trim();

  if (!name) return { error: "Nama progres wajib diisi." };
  if (name.length < 3) return { error: "Nama progres minimal 3 karakter." };
  if (name.length > 150)
    return { error: "Nama progres maksimal 150 karakter." };
  if (!project_id) return { error: "Proyek tidak valid." };
  if (!deadline) return { error: "Deadline wajib diisi." };
  if (!isValidDate(deadline)) return { error: "Deadline tidak valid." };
  if (!["low", "medium", "high"].includes(priority))
    return { error: "Prioritas tidak valid." };
  if (description.length > 1000)
    return { error: "Deskripsi maksimal 1000 karakter." };

  return {
    data: {
      name,
      project_id,
      deadline,
      priority,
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
  const parsed = validateProgressPayload(body);
  if ("error" in parsed) {
    return NextResponse.json(
      { status: "gagal", pesan: parsed.error },
      { status: 400 }
    );
  }

  const { data: proj } = await supabase
    .from("projects")
    .select("id")
    .eq("id", parsed.data.project_id)
    .maybeSingle();

  if (!proj) {
    return NextResponse.json(
      { status: "gagal", pesan: "Proyek tidak valid." },
      { status: 400 }
    );
  }

  const { data: maxRow } = await supabase
    .from("progresses")
    .select("position")
    .eq("status", "pending")
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextPos = maxRow ? maxRow.position + 1 : 1;

  const { error } = await supabase.from("progresses").insert({
    ...parsed.data,
    status: "pending",
    position: nextPos,
  });

  if (error) {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal menambahkan progres" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "sukses",
    pesan: "Progres berhasil ditambahkan.",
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
      { status: "gagal", pesan: "Progres tidak ditemukan." },
      { status: 400 }
    );
  }

  const parsed = validateProgressPayload(body);
  if ("error" in parsed) {
    return NextResponse.json(
      { status: "gagal", pesan: parsed.error },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("progresses")
    .update(parsed.data)
    .eq("id", id);

  if (error) {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal memperbarui progres" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "sukses",
    pesan: "Progres berhasil diperbarui.",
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
      { status: "gagal", pesan: "Progres tidak ditemukan." },
      { status: 400 }
    );
  }

  await supabase.from("sub_progresses").delete().eq("progress_id", id);

  const { error } = await supabase.from("progresses").delete().eq("id", id);
  if (error) {
    return NextResponse.json(
      { status: "gagal", pesan: "Gagal menghapus progres" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "sukses",
    pesan: "Progres berhasil dihapus.",
  });
}
