# Architecture

> Use this document to prepare for the defense. Every section answers "how does X work and why".

## 1. Folder structure

```
src/
  main.jsx        entry: Redux <Provider>, <RouterProvider>, auth listener, theme
  app/            store.js (Redux), router.jsx (all routes)
  layouts/        MainLayout, AuthLayout, ProfileLayout — shared frames with <Outlet />
  pages/          one file per page
  components/     reusable UI, each in its own folder with a CSS module
  features/       Redux slices: auth, workspace, bookmarks, ui (+ session.js)
  hooks/          custom hooks (data, business logic, browser APIs)
  services/       Firebase + business operations, cache, storage
  utils/          constants, validators, formatters, search (pure functions)
  styles/         variables.css (design tokens), globals.css
scripts/seed.mjs  demo data (Firebase Admin SDK)
docs/             ARCHITECTURE.md, API.md
```

**Layers (top → bottom):** page/component → hook → service → Firestore.
- **Components** only render and handle clicks/typing.
- **Hooks** hold UI-related business logic (`useSprintPlanning`, `useBookmarks`, `useTaskDetails`).
- **Services** do every request, data conversion, caching and persistence.
- `localStorage` is touched **only** in `services/storageService.js`.

## 2. Routing (`src/app/router.jsx`)

Data router: `createBrowserRouter` + `<RouterProvider>`.

```
MainLayout  (header: nav, team switcher, online indicator, theme, user · footer · toasts)
  /                      Home
  /about                 About               lazy
  /tasks                 Tasks list          public (guests: demo team read-only)
  /tasks/:taskId         Task details        lazy, dynamic
  /offline               Offline page
  ProtectedRoute
    /tasks/new           Create task
    /tasks/:taskId/edit  Edit task           dynamic
    /dashboard           Dashboard           lazy
    /sprints             Sprints CRUD        lazy
    /sprints/:sprintId   Planning + Kanban   lazy, dynamic
    /profile             ProfileLayout       lazy, nested:
        index · bookmarks · activity · settings
AuthLayout
  /login, /signup
*                        NotFound (404)
```

- **Nested routes / shared layouts:** a layout renders the frame + `<Outlet />`; the child route renders inside.
- **Pathless layout routes:** `MainLayout`, `AuthLayout`, `ProtectedRoute` have no `path`.
- **Lazy loading:** `React.lazy(() => import(...))` → separate JS chunk; `<Suspense>` in the layouts shows a spinner.
- **Errors:** `errorElement: <ErrorBoundary />` catches render errors and failed chunk loads.
- **Invalid ids:** the service returns `null` for a missing document (rules allow `get` of a missing doc), the page shows "Task not found".
- **Firebase Hosting rewrites** every path to `index.html`, so deep links and refresh work.

## 3. State management

| State | Where | Why |
|---|---|---|
| user, auth status/errors | Redux `authSlice` | header, routes, many pages |
| teams, current team (persisted) | Redux `workspaceSlice` | every page is "per team" |
| bookmarks (ids + notes) | Redux `bookmarksSlice` | the same star in list, details and profile |
| theme, page size, toasts | Redux `uiSlice` | global UI |
| task lists, details, sprints, stats | `useFetch` + service cache | page data — **not** copied into Redux |
| form inputs, open modals, drag state | local `useState` | only one component needs it |

**Session flow** (`main.jsx`, `features/session.js`):
`onAuthStateChanged` → `authChanged(user)` → `loadSession(user)` = load teams (+ auto-join the
demo team), bookmarks (+ merge guest bookmarks) and preferences. During a login/register request the
thunk loads the session itself when it finishes, so the data uses the final user (with name).

## 4. Custom hooks

| Hook | What it does |
|---|---|
| `useAuth` | auth state + `login/register/logout` (returns promises via `.unwrap()`) |
| `useDebounce(value, delay)` | value updates only after `delay` ms without changes |
| `useFetch(fetcher, deps)` | `{ data, error, isLoading, refetch }`; dedupe by JSON of deps; request-id guard; refetch on `online` |
| `useTaskQueryParams` | reads/validates/writes list params in the URL (`useSearchParams`) |
| `useSearchInput` | debounced search box synced with `?q=` both ways |
| `useBookmarks` | toggle, note, remove; guest vs user storage is decided in the slice thunks |
| `useSprintPlanning(id)` | real-time sprint/tasks/backlog, capacity (`useMemo`), add/remove, start, Kanban move (optimistic + rollback), log time, complete |
| `useTaskDetails(id)` | task + team + sprint + worklogs + comments + history, and their actions |
| `useWorkspace` | current team, members (`useMemo`), role, `canEdit`, switch/create/join team |
| `useOnlineStatus` | `useSyncExternalStore` over `online/offline` events |
| `usePreferences`, `useToast` | small wrappers over `uiSlice` |

**`useFetch` details**
- `requestKey = JSON(deps) + reloadCount`. The effect runs only when it changes → no duplicate requests.
- Each run gets `requestId`; a response is applied only if its id is still the latest → **stale responses never overwrite newer ones**.
- `useEffectEvent` lets the effect call the latest `fetcher` without listing it as a dependency.
- Previous data stays visible while the next page loads (`isLoading` + dimmed list).

**`useMemo` / `useCallback` where it matters**
- `useMemo`: capacity numbers, Kanban columns and the report preview (`useSprintPlanning`); member list (`useWorkspace`); parsed URL params (stable object → no refetch).
- `useCallback` + `React.memo`: `toggle` from `useBookmarks` is passed to every memoized `TaskCard`; a stable function means toggling one star re-renders only that card.

## 5. Tasks list (server-side query)

`tasksService.getTasks(teamId, params, uid)`:
1. Filters → `where(...)` equality clauses (status, priority, type, assignee incl. "me"/"none", sprint incl. "backlog").
2. Search → `where('searchTokens', 'array-contains', firstWord)`. `searchTokens` are all word prefixes of title + key (`utils/search.js`, shared with the seed).
3. Sort → `orderBy(field, direction)`.
4. Pagination → `limit(pageSize)` + `startAfter(lastDocOfPreviousPage)`. Cursors are cached per query key.
   Opening `?page=4` directly: one query with `limit(3 × pageSize)` gives the cursor.
5. Total → `getCountFromServer` with the same filters → numbered pagination (page size 12 / 24 / 48).

URL sync: `useTaskQueryParams` validates every param (invalid → default); any change except `page`
resets to page 1; only non-default values are written to keep links short.

**Indexes:** `firestore.indexes.json` relies on **index merging**: one composite index per
`(filterField, sortField, direction)` — `teamId`, `status`, `priority`, `type`, `assigneeId`,
`sprintId`, `searchTokens` × `createdAt`, `dueDate`, `priorityRank`, `estimateHours` × asc/desc.
Firestore merges them for any combination of filters, instead of one index per combination.

## 6. Caching strategy

Two layers:

1. **Network-first reads** (`firestoreUtils.readDocs/readDoc`): `getDocsFromServer` → on a
   network error `getDocsFromCache` (Firestore's persistent IndexedDB cache) and `fromCache: true`
   → UI shows "Showing offline data". Nothing cached → `OfflineError` → `/offline` page.
2. **In-memory cache** (`cache.js`): results are kept for 60 s by key (`tasks:list:...`, `task:<id>`,
   `sprints:<teamId>`...). Identical requests running at the same time share one promise.
   Offline (`fromCache`) results are not stored, so the server is tried again when back online.

**Invalidation:** every mutation calls `cache.invalidate(prefix)` for what it changed
(e.g. `moveTask` → `tasks:`, `task:<id>`, `stats:`, `my:`, `history:<id>`). A `generation` counter
stops late responses from refilling a cleared cache.

Real-time screens (sprint page) use `onSnapshot` instead — they're always up to date.

## 7. Sprint planning & execution (custom business feature)

- **Planning:** live backlog (`sprintId == null`, by priority) and sprint list; "Add →" / "← Remove"
  update `sprintId` (+ history). Capacity meter = Σ estimates vs `capacityHours` (`useMemo`), warning when over.
- **Start:** `startSprint` checks there is no other `active` sprint in the team.
- **Kanban:** `@dnd-kit/core` — columns are droppables, cards draggables; Pointer + Keyboard sensors,
  screen-reader announcements and a "Move to" select on each card. A move is **optimistic**: the
  card's status is overridden locally, `moveTask` writes task + history in one batch; on error the
  override is removed (rollback) and a toast explains it. `onSnapshot` keeps all viewers in sync.
- **Log time:** transaction — create worklog + `spentHours += hours`; progress bars update live.
- **Complete:** `calculateSprintReport(tasks)` (pure) → one batch saves report + status and moves
  unfinished tasks back to the backlog.

## 8. Security (`firestore.rules`)

A protected route only hides UI — the rules are the real protection:
- Guests read only teams with `isPublic == true` and their tasks/sprints.
- Team data: read if public or member; write only members.
- A user can add **only themselves**, as `member`, to a public team or with a valid invite code.
- Tasks: `authorId`, `createdAt`, `teamId` immutable; delete by author or owner/admin.
- Sprints: delete only `planned`, by creator or owner/admin.
- Worklogs/comments: create as yourself, edit/delete your own. History: create only.
- `users/{uid}` and bookmarks: owner only.

## 9. PWA & offline

- `vite-plugin-pwa` (`registerType: 'autoUpdate'`): manifest (name, icons 192/512 + maskable,
  standalone, colors), service worker precaches the app shell (all built JS/CSS/HTML/icons).
- Runtime caching: navigations network-first → `offline.html` fallback when nothing is cached;
  fonts & images cache-first; other JSON network-first. Firebase APIs are excluded (Firestore has its own cache).
- `UpdatePrompt` registers the SW and shows "New version available — Reload".
- Header shows Online/Offline; on reconnect a toast appears and every `useFetch` refetches.
- Mutations call `assertOnline()` first, so offline edits fail with a clear message.

## 10. Design system

CSS variables in `styles/variables.css`: a **neutral base** (white surfaces, near-black ink, grey
hairlines) with **one accent — green** for primary actions, active states, progress and "done".
Font: Helvetica Neue / Arial; hierarchy comes from weight, size and tight letter-spacing.
CSS Modules per component; dark theme = same token names with other values
(`<html data-theme="dark">`, applied from Redux in `main.jsx`).
Meaning never relies on color alone: status = a circle that fills up (○ ◐ ◕ ●, drawn in CSS),
priority = arrows (↓ – ↑ ⇈), critical/overdue/errors = inverted dark chips + ⚠ text.

## 11. Accessibility

Labels for every control, `aria-invalid` + `aria-describedby` + `aria-live` errors (`FormField`),
native `<dialog>` modals (focus trap, Esc), visible focus ring, skip link, `aria-pressed` stars,
keyboard drag & drop + "Move to" select, `role="status"/"alert"` for toasts and notices.
