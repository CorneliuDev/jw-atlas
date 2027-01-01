# JW Atlas — Project specification & status

**Last updated:** 2027-01-01 (status based on a read-only repo audit)
**Repo:** `CorneliuDev/jw-atlas` · **Live:** https://jw-atlas.vercel.app
**Supabase project:** `https://khwprptjkgaynwfwgsxh.supabase.co`

**How to use this doc:** it is the single source of truth for scope, decisions and progress. The original `biblical-atlas-app-specification.md` stays as the detailed reference; this doc condenses it and tracks status. Update the status markers and the changelog (section 14) after every step.

Status legend: ✅ done · 🔄 partial / in progress · ⬜ not started · ❓ needs verification · ⛔ descoped

> **Pivot note (2027-01-01):** JW Atlas is pivoting from a public community platform to a **personal Bible study tool** (private notes, not a sharing platform). Collaboration features are **FROZEN**: kept in code, no further development, nothing deleted. Frozen items: moderation queue and rejection reasons, ban/silence, role management UI, comments/threading, notifications, diff/versioning for moderation, share links, public library, bulk actions, resubmission flow. Details of the new direction are pending; the spec sections on roles, moderation, and public content will be rewritten later.

---

## 1. Overview

A web app combining an interactive map and a linked historical timeline for Bible study. The map is styled like an ancient-world relief map (no modern cities, roads or borders). Clicking a location shows notes, events and dates tied to it. A timeline lets users scrub through history; it filters what the map shows, and the map selection highlights the timeline.

Content is community-contributed, moderated by admins, and cross-referenced to official JW source material (jw.org / wol.jw.org) by citation and link only. No copyrighted text is stored.

---

## 2. Stack

| Layer | Choice (as installed) |
|---|---|
| Frontend + API | Next.js 16.3.2 (App Router, TypeScript) |
| Map engine | MapLibre GL JS, pinned to exactly `5.16.0` |
| Base map | Esri `World_Hillshade` / `World_Terrain_Base` raster tiles |
| Geometry/measurement | `@turf/turf` ^7.4.0 |
| Rich text | Tiptap 2.11.5 (editing) + `react-markdown` 9.0.1 (rendering) |
| Drawing | Custom draw modes inside `AtlasMap.tsx` (`@mapbox/mapbox-gl-draw` is NOT installed; the earlier plan to add it is superseded) |
| Timeline | Custom React component; no D3 or vis-timeline installed yet |
| Database | PostgreSQL + PostGIS on Supabase |
| Auth | Supabase Auth: email/password + Google OAuth |
| Hosting | Vercel (app) + Supabase (DB/auth) |
| Package manager | pnpm only |
| Dev environment | Windows (use PowerShell-compatible commands) |
| Version control | Fork (GUI); commit messages only, no raw git commands unless asked |

**Cost target:** $0/month at launch (Vercel + Supabase + Esri free tiers). Flag anything that risks this before building it.

---

## 3. Roles & permissions

| Capability | Guest | User | Contributor | Admin |
|---|---|---|---|---|
| View approved content | ✅ | ✅ | ✅ | ✅ |
| Create content | ❌ | ✅ (pending) | ✅ (auto-published) | ✅ (auto-published) |
| Bookmark / study trails | ❌ | ✅ | ✅ | ✅ |
| Comment | ❌ | ✅ | ✅ | ✅ |
| Approve/reject submissions | ❌ | ❌ | ❌ | ✅ |
| Edit/delete any content | ❌ | ❌ | ❌ | ✅ |
| Manage users (ban/silence/delete) | ❌ | ❌ | ❌ | ✅ |
| Assign roles | ❌ | ❌ | ❌ | ✅ |
| Dashboard | ❌ | own content | own content | global |

- **Contributor** is granted by an admin only, never self-service.
- **Account status** (separate from role): `active`; `silenced` (can log in, view, bookmark, comment, but cannot submit); `banned` (cannot log in; authored content stays visible unless an admin removes it).
- Role changes must be logged (who promoted whom, when).
- **Decision:** all content types use the same pending queue for the User role; Contributor/Admin auto-publish.

---

## 4. Feature status (from the repo audit)

### 4.1 Map
| Feature | Status | Notes |
|---|---|---|
| Relief base map, click-to-add place, pins, side panel | ✅ | `AtlasMap.tsx`, `SidePanel.tsx` |
| Notes attached to places | ✅ | |
| Confidence styling on pins (confirmed / disputed) | ✅ | branches in `AtlasMap.tsx` |
| Territory polygons with date-range filtering (year) | ✅ | `/api/v1/territories?year=` |
| Territory draw / detail / edit / form panels | ✅ | custom draw modes |
| Routes: rendering + draw/detail/edit/form panels | 🔄 | API present; SQL not in repo |
| Distance + area measurement (turf) | ✅ | `turf.length`, `turf.area` |
| Globe projection | ⛔ | permanently descoped |
| "Then vs. now" layer toggle | ⬜ | |
| Search (place, person, tribe, era, scripture) | ⬜ | not assigned to a phase in the original spec |

### 4.2 Timeline
| Feature | Status | Notes |
|---|---|---|
| Horizontal strip of notes, click to select | ✅ | `Timeline.tsx` |
| Map ↔ timeline linkage (click pin ↔ entry) | ✅ | |
| Era band (reference periods) | 🔄 | `EraBand.tsx`, `/api/v1/periods` |
| Territory year filter | 🔄 | lives in `AtlasMap.tsx`, not driven by the timeline scrub |
| Full zoomable axis with BC dates (D3/custom) | ⬜ | no D3 installed |
| Events (title, date/range, linked places) | ⬜ | no events API or UI found |
| Uncertain/approximate dating + chronology note | 🔄 | `approximate` flag displayed; chronology note not found |

### 4.3 People & tribes
| Feature | Status | Notes |
|---|---|---|
| People: create + detail pages | 🔄 | `/people/new`, `/people/[id]`, `/api/v1/my-people` |
| Tribes: create page + list API | 🔄 | `/tribes/new`, `/api/v1/tribes` |
| "Show everywhere associated with X" | ❓ | not audited |

### 4.4 Moderation & collaboration
| Feature | Status | Notes |
|---|---|---|
| Moderation queue: places and notes | ✅ | `/admin/moderation` |
| **Moderation for territories, routes, people, tribes** | ✅ | **FROZEN** — implemented via `src/lib/content/contentTypes.ts` and `/admin/moderation` (code written; run status of migrations 007–013 to be confirmed by owner) |
| Rejection reason input | ✅ | **FROZEN** — textarea wired in `ModerationQueueClient.tsx` |
| Notifications on approve/reject + `/notifications` page | ✅ | **FROZEN** |
| Diff view (before/after) | 🔄 | **FROZEN** — places only, via `content_versions` |
| Comments with threading | 🔄 | **FROZEN** — `CommentThread.tsx`, `comments/actions.ts` |
| Bulk approve/reject | ✅ | **FROZEN** — implemented in `ModerationQueueClient.tsx` |
| Server-enforced status via `enforce_content_status` | ✅ | insert + update guard (`008_security_hardening.sql`) for all 6 content tables |

### 4.5 User features
| Feature | Status | Notes |
|---|---|---|
| Email/password + Google OAuth | ✅ | |
| Dashboard | ✅ | `/dashboard` (❓ Public Library section: possible column-name bug) |
| Bookmarks / study trails | ✅ | `/bookmarks` + actions + `012_bookmarks_uniqueness.sql` (rename/delete/move/remove) |
| Shareable links | ✅ | **FROZEN** — `share_links`, `get_shared_content()`, `ShareButton.tsx`, `/s/[token]` (`013_share_links.sql`) |
| Read-along mode | ⬜ | Phase 4 |

### 4.6 Admin features
| Feature | Status | Notes |
|---|---|---|
| Role assignment UI | 🔄 | `/admin/users` + Server Action `changeUserRole` (see 10.1 for gaps) |
| Ban / silence UI | ⬜ | status enum exists; nothing changes it |
| Era layer management UI | ⬜ | |
| Analytics | ⬜ | Phase 4 |

### 4.7 Non-functional
| Requirement | Status |
|---|---|
| Rate limiting on sign-up and submissions | ⬜ |
| Localizable fields in the data model | ⬜ |
| Mobile responsiveness | ❓ not audited |
| Accessibility | ❓ not audited |
| Dark mode for UI chrome | ❓ not audited |
| Feature flags | ⬜ |
| `contentTypes` registry | ⬜ |

---

## 5. Data model

Base shape for content tables: `id` (uuid), `status` (`pending`/`approved`/`rejected`), `created_by`, `source_reference`, `source_url`, `scripture_reference`, `created_at`, `updated_at`. Dates: signed integer sort values (BC negative) + display string + `approximate` flag.

**Important:** only one migration (`supabase/migrations/006_territories_table.sql`) is committed. Every other table is used by the app but its SQL lives only in the remote Supabase project, so the schema cannot be rebuilt from the repo. See backlog item B3.

| Table | Used by app code | SQL in repo |
|---|---|---|
| `users` (role, status enums; created by trigger on sign-up) | ✅ | ⬜ |
| `places`, `notes` | ✅ | ⬜ |
| `territories` (PostGIS polygon, date range, RLS, grants, status trigger) | ✅ | ✅ (006) |
| `routes` (`route_waypoints` ❓) | ✅ | ⬜ |
| `people`, `tribes` | ✅ | ⬜ |
| `periods` | ✅ | ⬜ |
| `bookmarks`, `comments`, `notifications`, `content_versions` | ✅ | ⬜ |
| `role_change_log` | insert attempted by `changeUserRole` | ⬜ (❓ does it exist remotely, and with which columns?) |
| `events` | ⬜ | ⬜ |

❓ To verify (not covered by the audit): `content_visibility` enum (private by default), `scripture_reference` on territories/routes, route-level date ranges, join tables `person_territories`, `person_routes`, `tribe_places`, `tribe_territories`.

Every new table needs: RLS policies, explicit `grant` statements, the shared `enforce_content_status` trigger (content tables), and a migration file committed to `supabase/migrations/`.

---

## 6. Key workflows

1. **User submission:** create → `status = pending` (visible to creator and admins) → admin approves (public, notify) or rejects (notify with reason; creator can edit and resubmit).
2. **Contributor/Admin submission:** `status = approved` immediately.
3. **Role assignment:** admins only; logged; an admin must not be able to change their own role.
4. **Map/timeline linkage:** the timeline holds a current point or range; map layers show only items whose date range intersects it; clicking a pin selects its date; selecting a timeline item pans the map.

---

## 7. Architecture principles

- **Generic content model:** bookmarks, comments, versioning and notifications use polymorphic `content_type` + `content_id`.
- **One permission module:** `src/lib/content/permissions.ts` (`getCurrentAppUser`, `canCreateContent`, `canModifyContent`, `canModerateContent`). No type-specific permission or moderation logic elsewhere.
- **Content type registry** (`contentTypes.ts`): planned, not built. Moderation is currently hardcoded to places and notes, which is the main reason new types are not moderatable.
- **Versioned REST API:** `/api/v1/<domain>`. Current routes are GET-only; writes happen via Server Actions.
- **Composable frontend:** map layers from a config list, one generic detail view, timeline tracks as config (partly met; `AtlasMap.tsx` is large and stateful).
- **Defense in depth:** sensitive rules (status, role) enforced by database triggers, not only RLS or app code.
- **Migrations:** every schema change ships as a committed SQL file.

---

## 8. UI/UX direction

Minimal, flat, content-first; one accent colour; sentence case; collapsible side panel instead of modals; timeline at the bottom; pins differ by confidence and type; mobile uses a compact scrub bar and bottom sheet; dark-mode chrome with a fixed light relief map.

---

## 9. Legal & content policy

No verbatim JW publication text in the database or UI. Cite via `source_reference` / `source_url`. Contributors write original summaries; admins reject copy-pasted text. Re-check jw.org terms of use before launch.

---

## 10. Build plan and progress

### 10.1 Known issues (fix first)
| # | Issue | Where |
|---|---|---|
| I1 | `changeUserRole` has no guard against an admin changing their own role | `src/app/admin/users/actions.ts` |
| I2 | `role_change_log` insert result is not checked (fails silently); it uses column `target_user_id`, which must match the real table | same |
| I3 | No database trigger found that stops non-admins changing `role`/`status` on `public.users` (❓ may exist remotely); a user could self-promote through a direct API call | DB |
| I4 | Moderation queue only covers places and notes | `src/app/admin/moderation/*` |
| I5 | Rejection reason cannot be entered (UI sends `""`) | moderation `page.tsx` |
| I6 | ❓ `/dashboard` Public Library section may show nothing (column `name` vs `title` mismatch across tables) | `src/app/dashboard/page.tsx` |

### 10.2 Phase status
**Phase 1 — MVP:** ✅ complete and deployed.

**Phase 2 — Core completion:**
- Contributor role + permissions: 🔄 (I1–I3 outstanding)
- Territories with date ranges: ✅
- Routes/journeys: 🔄 (migration not in repo)
- People & tribes: 🔄
- Globe projection: ⬜ (❓ descoped?)
- Measurement tools: ✅
- Bookmarks/study trails: 🔄
- Shareable links: ⬜

**Phase 3 — Depth & polish:**
- Era reference layer: 🔄
- Comments and threading: 🔄
- Versioning and diff view: 🔄 (places only)
- Notifications: ✅ basic (reason UI missing)
- Confidence styling: ✅
- "Then vs. now" toggle: ⬜
- Mobile pass, accessibility pass: ❓
- Design and polish pass: ⬜ (planned after functional work)

**Phase 4 — Stretch:** ⬜ read-along mode, multi-language, analytics, genealogy visual layer.

### 10.3 Proposed next steps (in order)
1. Harden role management (I1–I3): self-edit guard, check the log insert, confirm/align `role_change_log`, add the role/status guard trigger, committed as a migration.
2. Extend moderation to territories, routes, people and tribes (I4), ideally via a small `contentTypes` registry; add the rejection-reason input (I5).
3. Export the existing schema into `supabase/migrations/` so the repo can rebuild the database (B3).
4. Fix the dashboard Public Library bug if confirmed (I6).
5. Finish bookmarks/study trails, then shareable links.
6. Ban/silence UI.
7. Decide on globe projection (build or formally descope).
8. Events, timeline scrub driving the map, full zoomable timeline axis.
9. Then-vs-now toggle, search, rate limiting, mobile and accessibility passes, design polish.

---

## 11. Working agreements

- One step at a time; short plan first, then wait for feedback.
- Roles: Claude does architecture, planning, debugging diagnosis and writes prompts for the implementation agent (Gemini). The agent edits the repo.
- **Audit before planning:** check the real repo state before assuming what exists. Agents must stop and report when files differ from the prompt.
- **Ask, never assume:** import paths, return shapes, file locations and table columns must be confirmed first.
- Put the file path as a comment at the top of every code file.
- Commit messages only (Fork); terminal commands in fenced blocks, PowerShell-compatible; prefer commands over manual file-creation instructions.
- Every step ends with a "how to verify" checklist; every response starts with the running progress checklist.
- Propose, don't silently substitute, changes to the spec or stack; flag cost or scope risk before building.

**Confirmed codebase facts**
- Server client: `import { createSupabaseServerClient } from "@/lib/supabase/server"` → `const supabase = await createSupabaseServerClient()`.
- `getCurrentAppUser()` returns `{ id, role, status } | null`; `canModerateContent(user)` is `user.role === "admin"`.
- Dynamic route params are Promises: `{ params }: { params: Promise<{ id: string }> }` then `await params`.
- Mutations use Server Actions (example: `src/app/admin/users/actions.ts`).

---

## 12. Lessons and gotchas

1. **Tables need RLS and grants.** Auto-expose is off. Every table needs policies plus `grant select/insert/update ... to anon, authenticated` (as appropriate).
2. **Verify files after multi-file commands or agent runs:** files can silently fail to save.
3. **Verify column names per table** in shared queries; selecting a non-existent column can silently skip side effects (e.g. notification inserts).
4. **Always check `error` on Supabase calls.** Unchecked inserts fail silently (I2).
5. **Pin MapLibre to `5.16.0` exactly**, no caret; v6.5.0 has a GeoJSON worker bug (issue #7105) that renders zero features.
6. **GeoJSON views need `security_invoker = true`** to respect RLS (e.g. `territories_geojson`).
7. **GeoJSON features need `properties.id`** set explicitly so click handlers can read the UUID.
8. **`enforce_content_status`** is one shared trigger function; attach it to every new content table.

---

## 13. Open questions and backlog

- Q1: Is globe projection still wanted, or descoped?
- Q2: Does `role_change_log` exist remotely? With which columns? Do any triggers or policies on `users` stop non-admins changing `role`/`status`?
- Q3: Where do `events` (and their timeline UI), search, bulk actions, rate limiting and the ban/silence UI belong in the phases? The original spec lists them but assigns no phase.
- Q4: Initial timeline date bounds (earliest supported year).
- Q5: Re-check jw.org linking/citation terms before launch.
- B3: Commit the full current schema as migrations.
- Revisit Esri tile usage and free-tier limits if traffic grows.

---

## 14. Changelog

| Date | Change |
|---|---|
| 2027-01-01 | Doc created from the spec and a read-only repo audit. Corrected earlier assumptions: Phase 2 is largely built (territories, measurement, routes/people/tribes/bookmarks partial), not just starting. Identified issues I1–I6. |


---

## Core backlog (personal study pivot)

1. ⬜ Search: `NavBar.tsx` input exists but has no handler
2. ⬜ "Everyone's / Just mine" view mode toggle in `NavBar.tsx`: marked coming soon, not wired
3. 🔄 `AtlasMap.tsx` does not pass `?year=` to `/api/v1/routes` (the API supports it)
4. 🔄 `AtlasMap.tsx` only handles `focusPlace`; `focusPerson`, `focusTribe`, `focusTerritory`, `focusRoute` (generated by `contentTypes.ts` and the people/tribes pages) are not handled
5. ⬜ No `/notes/[id]` page
6. ⬜ No `/people/[id]/edit` or `/tribes/[id]/edit` pages
7. ⬜ No delete flow for any content type
8. ⬜ Mobile: zero responsive Tailwind breakpoints in `src/components`; no bottom sheet
9. ⬜ No data export for a user's own data
10. ⬜ No "then vs. now" layer toggle
11. ⬜ No Bible chapter read-along
12. ⬜ No dark mode, no rate limiting, no feature flags
13. ⬜ Events, zoomable timeline with BC dates, timeline scrub filtering the map, era management UI: still not built

## Edit / Delete / Bookmark coverage per type

| Type | Edit | Delete | Bookmark |
|---|---|---|---|
| place | Yes | No | Yes |
| note | Panel-create only | No | No |
| territory | Via panel | No | No |
| route | Via panel | No | No |
| person | No | No | Yes |
| tribe | No | No | Yes |

## Known issues & completed hardening notes

- ✅ Completed (code written; migrations `007`–`013` run status to be confirmed by owner): `contentTypes` registry (`src/lib/content/contentTypes.ts`), moderation for all 6 types (frozen), ban/silence with enforcement in `middleware.ts` (frozen), `public.users` email no longer publicly readable (`admin_list_users()` RPC), update-time status guard on all 6 content tables, bookmarks/study trails, share links (frozen), people & tribes list/detail pages, `BookmarkButton` on place/person/tribe detail pages, migrations `010` (`routes`/`route_waypoints`) and `011` (join tables) under version control.
- Older form actions (`notes/actions.ts`, `people/actions.ts`, `tribes/actions.ts`) do not set `visibility` on insert while panel actions do.
- Dashboard and `/api/v1/my-*` filter on `visibility`.
- Source/scripture fields are missing on `notes` and `tribes`.
- Confidence pin styling is unverified.
- No baseline SQL migration exists for the pre-006 tables.
