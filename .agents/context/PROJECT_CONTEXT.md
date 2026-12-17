# Project Context — Project Tracker (Vercel + Supabase)

- **Last Updated**: 2026-12-17
- **Current Phase**: Phase 2 — UI Enhancements, Backup/Restore, & Dark Mode Implemented
- **Source Reference**: `/home/faazamu/ASADEV/project/tracker` (CodeIgniter 3.1.13 + MySQL 8.0 + Docker)
- **Target Workspace**: `/home/faazamu/PROJECT/tracker`

---

## 1. Project Goal & Non-Negotiable Constraints

1. **Easy Deployment**: Deploy seamlessly on **Vercel via GitHub** (`git push` → auto-deploy).
2. **Database & Auth**: Use **Supabase** (PostgreSQL + Supabase Auth).
3. **100% UI/UX Parity**: Match the existing CodeIgniter 3 app's UI/UX **exactly** — no visual changes, no extra features, no redesigned layouts.

---

## 2. Implemented Architecture & Files

### 2.1 Database & Auth (`supabase/` & `src/lib/supabase/`)
- **SQL Migration**: `supabase/migrations/0001_init.sql`
  - Tables: `project_groups`, `projects`, `progresses`, `sub_progresses` with `CHECK` constraints, `ON DELETE RESTRICT`, case-insensitive unique index on `project_groups(LOWER(name))`, `set_updated_at()` trigger, and RLS policies for `authenticated` role.
- **Supabase Clients**: `src/lib/supabase/client.ts`, `server.ts`, `admin.ts`, `middleware.ts`, and `src/middleware.ts` (protects all app & `/api/*` routes except `/auth/login`, `/auth/setup`, `/auth/forgot_password`, `/auth/reset_password`, `/api/auth/*`).

### 2.2 API Routes (`src/app/api/`)
- `/api/auth/setup` — First admin user creation (only when 0 users exist, uses `SUPABASE_SERVICE_ROLE_KEY`).
- `/api/auth/users` — Admin user list/create/delete.
- `/api/groups` — `GET`, `POST`, `PATCH`, `DELETE` (with `project_count` & restrict guard).
- `/api/projects` — `GET`, `POST`, `PATCH`, `DELETE` (with `progress_count` & restrict guard).
- `/api/progresses` — `GET` (board or `?archived=1`, `?id_group=`, `?id_project=`, batch subtask counts/previews & notes preview), `POST`, `PATCH` (5 content fields only), `DELETE` (deletes subtasks + progress).
- `/api/progresses/archive` — `POST` (`archive` from Done, `restore` from Archive).
- `/api/progresses/reorder` — `POST` (`status`, `order[]`).
- `/api/progresses/notes` — `POST` (`id`, `notes` max 2000).
- `/api/subtasks` — `GET`, `POST`, `DELETE`.
- `/api/subtasks/reorder` — `POST` (`status`, `order[]`).
- `/api/backup` — `GET` (export `project_groups`, `projects`, `progresses`, `sub_progresses` as JSON).
- `/api/restore` — `POST` (clear existing rows child-to-parent and re-insert with FK ID remapping so PostgreSQL sequences stay in sync).

### 2.3 Pages & UI (`src/app/` & `src/components/`)
- Exact CSS & static assets copied to `public/assets/` and `public/cdn/lib/`.
- `AppShell.tsx`: Topbar pill nav, gear dropdown, mobile bottom nav, setting modal, footer, 3-option theme switcher (`Terang` / `Gelap` / `Sistem` via `localStorage` `tracker_theme` + `prefers-color-scheme`), and JSON Backup/Restore triggers.
- `UbuntuFolderIcon.tsx` & `ViewModeToggle.tsx`: Flat Ubuntu-style SVG folder icons (project color for projects, monochrome `#262626` for groups, no inner glyph/gradient) and icon-only view toggle matching Board's filter button size.
- `ToastProvider.tsx` & `ConfirmProvider.tsx` & `ModalFrame.tsx`: Exact toastr & bootbox look/behavior without jQuery.
- `BoardView.tsx` & `TaskDetailView.tsx` (`/`, `src/app/page.tsx`): Guards (`empty_group`, `empty_project`), 3-column SortableJS kanban (`Inbox`, `Progress`, `Done`), hover preview popover, filter modal (`localStorage` `tracker_board_filter`), mobile board (`mstatus-cards`, sliding `mpanel__track`, `.mobile-fab`), page-swap task detail with Notes + 3-column Subtask SortableJS board.
- `group/page.tsx`, `project/page.tsx`, `archive/page.tsx`: Group & Project pages support both Folder view (default, no pagination, floating mobile search/filter bar above bottom navbar, single-click to open Edit modal with Delete button inside, `.preview-pop` hover detail) and Table view (with column filters & pagination). Archive page uses table view.
- `auth/login`, `auth/setup`, `auth/forgot_password`, `auth/reset_password`, `auth/change_password`, `auth/page.tsx`.

---

## 3. Current Status & Recent Changes

- **2026-12-14**:
  - Created context persistence system (`.agents/skills/project-context/SKILL.md`, `AGENTS.md`, `GEMINI.md`, `.agents/context/PROJECT_CONTEXT.md`).
  - Scaffolded & implemented full Next.js (App Router + TypeScript) + Supabase application in `/home/faazamu/PROJECT/tracker`.
  - Created `supabase/migrations/0001_init.sql`, `.env.example`, and `README.md`.
  - Fixed `CookieOptions` typing in `server.ts` & `middleware.ts`; `npm run typecheck` passed with 0 errors and `npm run build` compiled cleanly.
  - Updated `/api/auth/setup/route.ts` to surface `listErr.message` for easier debugging of `SUPABASE_SERVICE_ROLE_KEY` / Supabase Admin API errors.
  - Made `supabase/migrations/0001_init.sql` idempotent (`DROP TRIGGER IF EXISTS`, `DROP POLICY IF EXISTS`) and surfaced `error.message` in `/api/groups/route.ts`.
  - Added explicit `GRANT USAGE`, `GRANT ALL ON TABLE`, and `GRANT USAGE, SELECT ON ALL SEQUENCES` for `authenticated` and `service_role` in `0001_init.sql` to fix `permission denied for table`.
  - Switched `/auth/login` to Google-only OAuth (`signInWithOAuth`), added `/auth/callback` PKCE exchange route, and updated middleware & `AppShell` menu.
  - Restricted Google OAuth login and session access strictly to `ahmadfaazamubaarok26@gmail.com` (configurable via `ALLOWED_EMAIL`) in `/auth/callback` and `middleware.ts`.
  - Centered `.auth-shell` vertically and horizontally (`min-height: 100vh; align-items: center;`) in `src/app/globals.css`.
  - Fixed modal scrolling when taller than viewport in `src/components/ModalFrame.tsx` (`overflowY: "auto"` and `modal-open` on `document.body`).
  - Fixed mobile bottom-sheet `.modal-body` scrolling by making `.modal_dinamis` a proper flex container (`flex: 1 1 auto; min-height: 0`) in `src/app/globals.css`.
  - Added fallback `groups[0].id` for `formGroupId` in `src/app/project/page.tsx` and surfaced `grpError.message` / `error.message` in `src/app/api/projects/route.ts`.
  - Fixed SortableJS + React `removeChild` `NotFoundError` in `BoardView.tsx` & `TaskDetailView.tsx` by reverting SortableJS DOM mutations in `onEnd` before React state reconciliation.
  - Implemented 100% mobile board interaction parity in `BoardView.tsx`: swipe left (Edit/Delete), swipe right on Done (Archive), and long-press (280ms) drag-and-drop onto status cards & vertical reorder.
  - Optimized reorder latency: parallelized DB updates with `Promise.all` in `/api/progresses/reorder` and `/api/subtasks/reorder`, and added optimistic UI state updates in `BoardView.tsx` for instant drag-and-drop feedback.

- **2026-12-17**:
  - Added Ubuntu-style Folder view mode alongside Table view on `/group` and `/project` (`UbuntuFolderIcon.tsx`, `ViewModeToggle.tsx`), using flat solid folder colors (project color for projects, `#262626` monochrome for groups), thin folder name text, no cards/extra text, no pagination in folder mode, single-click to edit with Delete inside modal, and `.preview-pop` hover detail.
  - Positioned `.folder-toolbar` floating directly above `.mobile-bottom-nav` on mobile (`<= 768px`).
  - Added JSON Backup & Restore (`/api/backup`, `/api/restore`, UI buttons in `AppShell.tsx` desktop dropdown & mobile setting modal) and converted legacy `tracker/tracker.sql` into `tracker/tracker-restore.json` (2 groups, 15 projects, 24 progresses, 59 sub_progresses; kept untracked locally).
  - Added 3-option theme switcher (`Terang` / `Gelap` / `Sistem`) with anti-FOUC inline script in `layout.tsx` and full dark mode CSS variables/overrides in `globals.css` & `app.css` (`.mpanel__count`, `.mstatus-card`, `.mobile-fab`, `.chip--done`, etc.).

---

## 4. Next Steps

1. User can import `tracker/tracker-restore.json` via **Pengaturan Akun → Restore Data (JSON)**.
2. Continue feature/UI refinements as needed.
