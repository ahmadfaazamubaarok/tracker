export type Priority = "low" | "medium" | "high";
export type ProgressStatus = "pending" | "wip" | "done";

export interface ProjectGroup {
  id: number;
  name: string;
  project_count?: number;
  created_at: string;
  updated_at: string | null;
}

export interface Project {
  id: number;
  group_id: number;
  group_name?: string;
  name: string;
  description: string | null;
  domain: string;
  directory_path: string;
  color: string;
  progress_count?: number;
  created_at: string;
  updated_at: string | null;
}

export interface SubtaskPreview {
  id: number;
  name: string;
  status: ProgressStatus;
}

export interface ProgressCard {
  id: number;
  project_id: number;
  name: string;
  description: string | null;
  notes: string | null;
  deadline: string;
  terlambat: boolean;
  priority: Priority;
  priority_label: string;
  status: ProgressStatus;
  position: number;
  archived: boolean;
  archived_at: string | null;
  project_name: string;
  project_color: string;
  group_id: number;
  group_name: string;
  subtask_total: number;
  subtask_done: number;
  notes_preview: string;
  notes_truncated: boolean;
  subtasks: {
    pending: string[];
    wip: string[];
    done: string[];
  };
  subtask_hidden: {
    pending: number;
    wip: number;
    done: number;
  };
}

export interface SubProgress {
  id: number;
  progress_id: number;
  name: string;
  status: ProgressStatus;
  position: number;
  created_at?: string;
  updated_at?: string | null;
}

export interface ApiResult<T = unknown> {
  status: "sukses" | "gagal";
  pesan: string;
  data?: T;
}
