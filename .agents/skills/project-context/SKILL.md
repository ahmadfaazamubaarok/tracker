---
name: project-context
description: >-
  Manage persistent project context across AI chat sessions. Use at the start
  of every session to read the current project state, architecture, decisions,
  and TODOs, and update the context file whenever code, schema, configuration,
  or plans change.
---

# Project Context Persistence Skill

This skill ensures continuity across AI chat sessions in this repository by maintaining a single source of truth in `.agents/context/PROJECT_CONTEXT.md`.

## Context File Location

- Primary context file: `.agents/context/PROJECT_CONTEXT.md`
- Detailed session/decision log (optional overflow): `.agents/context/CHANGELOG.md`

## Mandatory Workflow

### 1. On Session Start (Read First)
Before proposing changes or writing code in a new session:
1. Read `.agents/context/PROJECT_CONTEXT.md` completely.
2. Check `git status` or recent files if needed to verify the context matches the current workspace state.
3. Briefly acknowledge the current state/phase only if relevant to the user's request.

### 2. During & After Work (Write Updates)
Update `.agents/context/PROJECT_CONTEXT.md` whenever ANY of the following happen:
- A new feature, page, API route, or database table/migration is designed or implemented.
- An architectural decision or tech-stack choice is made or changed.
- Environment variables, deployment config (Vercel, Supabase), or dependencies change.
- Bugs are discovered/fixed, or verification/test results are obtained.
- The current phase or next-step TODO list changes.

### 3. What to Keep in `PROJECT_CONTEXT.md`
Keep the file concise, structured, and scannable (under ~300 lines; move old completed history to `CHANGELOG.md` if it grows):
- **Project Overview**: Goal, target deployment (Vercel via GitHub), database (Supabase), UI/UX parity constraint.
- **Tech Stack & Architecture**: Chosen framework, styling, auth, DB client.
- **Database Schema & Supabase Setup**: Tables, columns, RLS policies, auth mapping.
- **UI/UX Parity Checklist**: Exact pages, components, colors, fonts, layouts from `/home/faazamu/ASADEV/project/tracker`.
- **Current Status & Recent Changes**: Dated summary of what is done.
- **Next Steps / Open Questions**: Actionable checklist for the next session.

### 4. Verification
After updating `.agents/context/PROJECT_CONTEXT.md`, verify:
- The `Last Updated` timestamp and `Current Phase` are accurate.
- No secrets, API keys, or passwords are written into the context file.
