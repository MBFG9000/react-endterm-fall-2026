# Project Brief: Team Task Tracker with Kanban Board

You are helping me build my React end-term project. I am a beginner and I will have to **defend this project alone** — explain the architecture, routing, services, custom hooks, state management, caching and PWA, and do live coding. So the code must be simple, readable and explainable.

## How to work with me

- Plain **JavaScript** (no TypeScript), function components and hooks only.
- Prefer the simplest solution that fully meets the requirement. No clever abstractions.
- Short comments in the code explaining *why*, not *what*.
- Work in **milestones** (see the plan at the end). After each milestone: stop, summarize in simple words what you built and how it works, tell me how to test it, and wait for my OK.
- Keep `docs/ARCHITECTURE.md` updated as you go (folder structure, data flow, hooks, caching, PWA) — I will use it to prepare for the defense.
- Never hardcode data arrays in place of API calls. Never filter/sort an already fetched page on the client instead of querying the database.

## Hard requirements (graded — every item must be met)

- Public HTTPS deployment (Firebase Hosting). Everything must work on the deployed version: auth, routing (SPA rewrites), data, PWA.
- React Router: nested routes, shared layouts, dynamic routes, custom 404 page.
- `React.lazy` + `Suspense` for at least 3 pages (do it for Dashboard, Sprints, Sprint Details, Task Details, Profile, About).
- Separate folders for pages, reusable components, custom hooks, services, styles. Components only render and handle interaction; all requests, data transformation, caching, persistence and business logic live in services or hooks.
- **No `localStorage` access in UI components** — only through `src/services/storageService.js`.
- Each page in its own component file.

## Tech stack

- React + Vite
- React Router (data router or `<Routes>`, your choice — keep it simple)
- **Redux Toolkit** + react-redux for global state
- Firebase **Authentication** (email/password) + **Cloud Firestore** (no custom backend)
- `@dnd-kit/core` + `@dnd-kit/sortable` for the Kanban board (keyboard sensor too, for accessibility)
- `vite-plugin-pwa` (Workbox) for the PWA
- Firebase CLI for Hosting, Firestore rules and indexes
- Styling: CSS Modules + global CSS variables (light/dark theme). A small chart lib (e.g. Recharts) is allowed for the dashboard.

## Already done (starter project exists)

Vite project with `src/api/firebase.js`, `src/api/auth.js`, an `authSlice` (user, isChecked, isLoading, error; thunks login/register/logout), Login/Register pages, `ProtectedRoute`, a placeholder Teams page. Refactor it to the structure below (rename `api/` → `services/`), and upgrade signup validation.

## Domain and entities

The app is a team task tracker. Teams plan work in **sprints**, tasks move across a **Kanban board**, members **log time**, and a sprint ends with a **report**.

| Requirement | Entity in this project |
|---|---|
| Primary entity (Items, 100+ records, search/filters/sort/pagination) | **Tasks** |
| Secondary entity (full CRUD) | **Sprints** |
| Third resource / custom business feature | **Sprint planning & execution**: assign tasks to a sprint with capacity check → start sprint → move tasks on the Kanban board + log time (worklogs) → complete sprint: report is calculated and unfinished tasks go back to the backlog |
| Personalized feature | **Bookmarks** (starred tasks with a private note) + "My work" (tasks assigned to me, my worklogs) |

## Data models (Firestore)

Document every model with JSDoc in its service file and in `docs/API.md`.

```
users/{uid}                         — PRIVATE (only the owner can read/write)
  displayName, email, avatarUrl, createdAt
  teamIds: string[]
  preferences: { theme: 'light'|'dark', pageSize: number }

users/{uid}/bookmarks/{taskId}      — PRIVATE
  taskId, teamId, taskKey, taskTitle (snapshot), note (0–200 chars), createdAt, updatedAt

teams/{teamId}
  name, key ('WEB' — prefix for task keys), ownerId, isPublic (true only for the demo team)
  members: { [uid]: { role: 'owner'|'admin'|'member', name, avatarUrl } }   // public profile info lives here, so users/{uid} stays private
  memberIds: string[]
  taskCounter: number
  createdAt

inviteCodes/{code}                  — { teamId }. Allow `get`, deny `list`.

sprints/{sprintId}
  teamId, name (3–60), goal (0–200), startDate, endDate (> startDate), capacityHours (> 0)
  status: 'planned'|'active'|'completed'
  report: null | { totalTasks, completedTasks, plannedHours, spentHours, completionRate, completedAt }
  createdBy, createdAt, updatedAt

tasks/{taskId}
  teamId, sprintId (null = backlog)
  number, key ('WEB-42')
  title (3–120), description
  status: 'todo'|'in_progress'|'review'|'done'      // fixed set = Kanban columns
  priority: 'low'|'medium'|'high'|'critical', priorityRank: 1–4 (for sorting)
  type: 'task'|'bug'|'feature'
  labels: string[]
  authorId (set on create, immutable), reporterId (defaults to author), assigneeId | null
  assignee: { name, avatarUrl } | null            // denormalized snapshot for display
  estimateHours, spentHours (only changed via worklogs, in a transaction)
  dueDate (required — needed for sorting)
  searchTokens: string[]                          // lowercase word prefixes of title + key, for server-side search
  createdAt, updatedAt, closedAt | null

tasks/{taskId}/worklogs/{id}   — userId, userName, hours (0.25–24), date, note, createdAt
tasks/{taskId}/comments/{id}   — authorId, authorName, text (1–1000), createdAt, updatedAt
tasks/{taskId}/history/{id}    — userId, userName, field, from, to, createdAt   (append-only)
```

Task details page must show at least: key, title, description, status, priority, type, labels, assignee, reporter, author, sprint, estimate vs spent (progress bar), due date (overdue highlight), created/updated dates, worklogs, comments, history.

## Seed data

Create `scripts/seed.mjs` (Firebase Admin SDK, run locally once with a service account; document in README):
- a public **Demo Workspace** team (`isPublic: true`) with ~8 demo members
- 3 sprints: one completed (with report), one active, one planned
- **120+ tasks** with varied status, priority, type, labels, assignees, due dates (some overdue), estimates; some with worklogs, comments and history
- correct `searchTokens`, `taskCounter`, keys

## Access model and security rules

Write `firestore.rules` and deploy them. A protected React route alone is not security.
- Guests (not signed in) can **read** the public Demo Workspace (tasks, sprints) — read-only.
- On signup the user is added to the Demo Workspace as `member` (a user may only add **themselves**, with role `member`, to a public team or to a team via a valid invite code), so graders can test everything immediately.
- Users can create their own teams (become owner) and join others via invite code.
- Team data (tasks, sprints, subcollections): read if team is public or user is a member; write only members.
- Tasks: `authorId` and `createdAt` can never change; delete only by author or team owner/admin.
- Sprints: create/update by members; delete only `planned` sprints, by creator or owner/admin.
- Worklogs: create only with `userId == request.auth.uid`; edit/delete only own.
- History: create only, no update/delete.
- `users/{uid}` and `users/{uid}/bookmarks`: only the owner. Nobody can read another user's private data.

## Routing

```
MainLayout (header with nav, team switcher, user info, online/offline indicator, footer)
  /                     Home (public)
  /about                About (public, lazy)
  /tasks                Tasks list — Items List (public: guests see Demo Workspace read-only)
  /tasks/new            Create task (protected)
  /tasks/:taskId        Task details — Item Details (lazy, dynamic)
  /tasks/:taskId/edit   Edit task (protected)
  /dashboard            Dashboard (protected, lazy)
  /sprints              Sprints management — Secondary Entity CRUD (protected, lazy)
  /sprints/:sprintId    Sprint planning + Kanban board — business feature (protected, lazy, dynamic)
  /profile              ProfileLayout (protected, lazy) with nested routes:
      index             Overview: account info + personal activity stats
      bookmarks         My bookmarks (view, edit note, remove)
      activity          Tasks assigned to me + my recent worklogs
      settings          Preferences (theme, default page size) + my teams (create team, join by code, show invite code)
  /offline              Offline page
AuthLayout
  /login, /signup
*                       NotFound (404)
```

Invalid IDs (`/tasks/does-not-exist`) must show a friendly "not found" state, not crash.

## Tasks list: search, filters, sorting, pagination (server-side, Firestore)

All query logic lives in `tasksService.getTasks(teamId, params)` and runs **in Firestore**, not on fetched data.
- **Search**: debounced input (400 ms) → `where('searchTokens', 'array-contains', term.toLowerCase())`.
- **Filters (5)**: status, priority, type, assignee (incl. "Assigned to me"), sprint (incl. "Backlog" = `sprintId == null`) — all equality filters, combinable with each other and with search. (Labels are shown on cards but are not a filter: Firestore allows only one `array-contains` per query and it is used by search.)
- **Sorting** (field + direction): createdAt, dueDate, priorityRank, estimateHours.
- **Pagination**: page number + configurable page size (10 / 20 / 50). Total via `getCountFromServer` with the same filters. Load pages with Firestore cursors (`startAfter`) and cache page cursors per query key; if a cursor is missing (e.g. user opens `?page=4` directly), get it with one server query. Show "Page X of Y".
- **URL sync** with `useSearchParams`: `q, status, priority, type, assignee, sprint, sort, order, page, pageSize`. Survives refresh and back/forward. Invalid values fall back to defaults. Changing a filter resets page to 1. "Clear filters" button.
- Put all needed composite indexes in `firestore.indexes.json` (rely on Firestore index merging: indexes like `teamId + <filterField> + <sortField>`); verify every filter/sort combination works on the deployed app.
- **No duplicate requests** for unchanged params; **stale responses never overwrite newer ones** (request id guard in `useFetch`).
- Handle loading (skeletons), errors (retry button), empty results ("No tasks match your filters").

## Secondary entity: Sprints CRUD (`/sprints`)

List (team's sprints with status badges), create/edit in a reusable form (modal), delete with confirmation. Validation: name 3–60, end date after start date, capacity > 0, only one `active` sprint per team. Loading, error and success feedback (toasts). Changes persist after reload.

## Custom business feature: Sprint planning & execution (`/sprints/:sprintId`)

- **Planning** (status `planned`): backlog panel (tasks with `sprintId == null`) and sprint panel; add/remove tasks; live capacity meter (sum of estimates vs capacityHours, warning when over).
- **Start sprint**: only if no other active sprint; status → `active`.
- **Kanban board** (status `active`): 4 columns (To Do, In Progress, Review, Done), drag and drop with @dnd-kit (mouse + keyboard). Moving a card updates `status`, `updatedAt`, `closedAt` (when Done) and writes a `history` entry in one batch. Optimistic UI with rollback on error. Real-time updates via `onSnapshot`.
- **Log time** from a card or the task page: worklog + `spentHours` increment in one transaction; progress bars update.
- **Complete sprint**: calculate the report (total/completed tasks, planned vs spent hours, completion %), save it on the sprint, move unfinished tasks back to backlog (`sprintId: null`) in a batch, status → `completed`. Show the report on the page.

## Authentication

- Firebase Auth email/password. Session persists (browserLocalPersistence).
- **Signup validation**: valid email, password ≥ 8 characters with at least one number and one special character, password confirmation must match, name required. Show field-level errors.
- Login, logout, auth loading state (no flash of login page), readable error messages.
- Auth state in Redux (`authSlice`), kept in sync with `onAuthStateChanged`.
- Show the signed-in user (name/avatar initials) in the header.
- Protected routes redirect to `/login` and return the user to the page they wanted after login.

## Personalized features and profile

- **Bookmarks**: star/unstar a task from the list and details pages; edit a private note; remove. Stored in `users/{uid}/bookmarks`.
- **Guests** can bookmark too — stored locally through `storageService`; on login, guest bookmarks are merged into Firestore and the local copy is cleared. Guest preferences (theme, page size) are stored locally too.
- Data survives logout/login. A user can never read another user's bookmarks (rules).
- Profile overview: name, email, member since, teams, and personal activity (assigned to me: open/done, hours logged this week, bookmarks count).

## State management and hooks

**Redux (global, shared state only):**
- `authSlice` — user, auth status, errors
- `workspaceSlice` — current teamId (persisted via storageService), teams list
- `bookmarksSlice` — bookmarked task ids + notes (so stars are consistent everywhere)
- `uiSlice` — theme, toasts

Page data (task lists, task details, sprints, stats) is **not** copied into Redux; it is loaded with `useFetch` + the service cache. Form inputs, modals, drag state = local `useState`. Avoid duplicated state.

**Custom hooks (at least these):**
- `useDebounce(value, delay)`
- `useFetch(fetcher, deps)` → `{ data, error, isLoading, refetch }`, with request-id stale-response guard and dedupe of unchanged params
- `useTaskQueryParams()` — reads/validates/writes list params via `useSearchParams`
- `useBookmarks()` — business logic: toggle, update note, guest vs signed-in storage, merge on login
- `useSprintPlanning(sprintId)` — business logic: tasks in sprint, capacity (`useMemo`), add/remove, start, complete
- `useOnlineStatus()`
- `useAuth()` — convenient wrapper over the auth slice

Use `useMemo` / `useCallback` where they actually matter (derived stats, handlers passed to memoized cards) and explain why in comments.

## Services and caching

```
src/services/
  firebase.js          init; Firestore with persistentLocalCache (offline data)
  authService.js
  tasksService.js      getTasks(params), getTaskById, createTask, updateTask, deleteTask, moveTask, buildSearchTokens
  sprintsService.js    CRUD + addTaskToSprint, removeTaskFromSprint, startSprint, completeSprint
  worklogsService.js
  commentsService.js
  historyService.js
  teamsService.js      createTeam, joinByCode, getMyTeams
  bookmarksService.js
  statsService.js      dashboard aggregations
  storageService.js    the ONLY place that touches localStorage
  cache.js             small in-memory cache: get/set with TTL, invalidate(prefix)
```

- **Caching strategy (explainable at defense):** reads are **network-first** — try the server (`getDocsFromServer`/`getDocFromServer`), on network failure fall back to Firestore's local cache (`getDocsFromCache`) and mark the result `fromCache: true` so the UI shows "Showing offline data". Plus the in-memory `cache.js` (TTL ~60 s) to avoid repeated requests.
- **Cache invalidation:** every mutation (create/update/delete task, move, worklog, sprint changes) calls `cache.invalidate(...)` for affected keys.

## Dashboard (`/dashboard`)

Based on real data of the current team, using Firestore aggregations (`getCountFromServer`, `getAggregateFromServer` with `count`/`sum`/`average`):
- **Stat cards (≥ 4)**: total tasks, open tasks, overdue tasks, completion rate %, total hours logged, active sprint progress.
- **Breakdowns (≥ 2)**: tasks by status, tasks by priority, workload by assignee (open tasks + estimated hours).
- **Interactive**: sprint selector filters the dashboard; clicking a stat/bar navigates to `/tasks` with matching query params (e.g. `?status=review`, `?assignee=uid`).

## PWA and offline (mandatory)

- `vite-plugin-pwa`: valid manifest (name, short_name, description, icons 192/512 + maskable, `display: standalone`, theme/background colors, start_url).
- Service Worker registered and active (`registerType: 'autoUpdate'`, show "New version available — reload" prompt).
- Precache the app shell and static assets.
- Runtime caching: fonts and images **cache-first**; any HTTP data/JSON **network-first**.
- Firestore data offline: persistent local cache + network-first fallback in services (see above).
- Dedicated **offline page**: `public/offline.html` as navigation fallback when nothing is cached, and the in-app `/offline` page shown when required data is unavailable offline.
- Online/offline indicator in the header; on reconnect, show a toast and refetch.
- Previously viewed tasks/sprints stay viewable offline.
- Write in README how to test: install the app, go offline in DevTools, navigate, reconnect. Run Lighthouse PWA check on the deployed URL.

## UI / UX

- Responsive (mobile → desktop), consistent navigation, light/dark theme.
- Reusable components: `Button`, `Input`, `Select`, `FormField`, `Card`, `TaskCard`, `Modal`, `ConfirmDialog`, `Spinner`, `Skeleton`, `ErrorMessage`, `EmptyState`, `Pagination`, `Toast`, `Badge`, `ProgressBar`.
- Accessible forms (labels, `aria-invalid`, `aria-live` for errors), focus states, keyboard support.
- An `ErrorBoundary` around routes. No broken links, no dead buttons, no unhandled promise rejections.

## Folder structure

```
src/
  app/          store.js, router.jsx
  layouts/      MainLayout, AuthLayout, ProfileLayout
  pages/        one file per page
  components/   reusable UI (+ CSS modules)
  features/     slices: auth, workspace, bookmarks, ui
  hooks/        custom hooks
  services/     Firebase + business operations, cache, storage
  utils/        validators, formatters, constants
  styles/       globals.css, variables.css
docs/           ARCHITECTURE.md, API.md
scripts/        seed.mjs
```

## README (required for submission)

Project description, live URL, features list (mapped to the grading criteria), tech stack, setup steps, **environment variable names** (`VITE_FIREBASE_*`), how to seed, how to deploy (Firebase Hosting + rules + indexes), API/data model documentation (link to `docs/API.md`), PWA testing steps, demo account.

## Milestones

1. Restructure starter, router with layouts, lazy pages, 404, Home/About; signup validation upgrade.
2. Firestore models, security rules, indexes, seed script (120+ tasks); deploy to Firebase Hosting early.
3. Tasks list: service query, filters, search, sorting, pagination, URL sync, `useDebounce`, `useFetch`, `useTaskQueryParams`.
4. Task details + create/edit/delete task, comments, history, worklogs.
5. Teams: workspace slice, team switcher, create/join by invite code, auto-join demo team.
6. Sprints CRUD.
7. Sprint planning + Kanban board + complete sprint report.
8. Bookmarks (guest + user, merge on login), Profile with nested routes.
9. Dashboard.
10. PWA + offline + caching/invalidation.
11. UI polish, responsiveness, accessibility, error handling pass.
12. README, docs, final deploy and a checklist run against every requirement above.

Start with milestone 1.
