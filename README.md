# TeamTracker — team task tracker with a Kanban board

## About the project

TeamTracker is a task tracker for small teams, built as a React end-term project.
A team keeps its work as **tasks**, plans it in time-boxed **sprints** with a capacity check,
moves tasks across a **Kanban board**, **logs time**, and every sprint ends with a saved **report**.
A **dashboard** shows open work, overdue tasks and the workload of each person.

- **Live app:** https://react-fall-2026-endterm.web.app
- **Repository:** https://github.com/MBFG9000/react-endterm-fall-2026

**What you can do**
- Browse 125 tasks with search, 5 filters, sorting and pagination — all done by the database, kept in the URL.
- Open a task: details, inline editing of single fields, worklogs, comments and change history.
- Plan a sprint (backlog → sprint with a capacity meter), start it, move cards on the Kanban board
  (mouse, touch or keyboard), complete it and get a report.
- Star tasks with a private note (guests too — merged into the account on login).
- Works as an installable **PWA** with offline mode; light and dark theme; mobile friendly.

**Try it without signing up**
- As a **guest** you can browse the public *Demo Workspace* read-only.
- Press **“I am a test user”** (Home, Login or Signup page) — one click signs in to a shared demo
  account with full member rights. Manual login: `test.user@teamtracker.demo` / `TestUser!2026`.
- Or sign up with any email — new accounts join the Demo Workspace automatically.

## Run locally

**You need:** Node.js 22+ and npm, and a Firebase project (free *Spark* plan is enough).

1. **Get the code and install dependencies**
   ```bash
   git clone https://github.com/MBFG9000/react-endterm-fall-2026.git
   cd react-endterm-fall-2026
   npm install
   ```
2. **Set up Firebase** (console.firebase.google.com): create a project, add a **Web app**,
   enable **Authentication → Email/Password**, and create a **Firestore database** (production mode).
3. **Environment variables** — copy the template and paste the values from the Web app config
   (*Project settings → Your apps*):
   ```bash
   cp .env.example .env.local
   ```

   | Variable | From Firebase web app config |
   |---|---|
   | `VITE_FIREBASE_API_KEY` | apiKey |
   | `VITE_FIREBASE_AUTH_DOMAIN` | authDomain |
   | `VITE_FIREBASE_PROJECT_ID` | projectId |
   | `VITE_FIREBASE_STORAGE_BUCKET` | storageBucket |
   | `VITE_FIREBASE_MESSAGING_SENDER_ID` | messagingSenderId |
   | `VITE_FIREBASE_APP_ID` | appId |

4. **Security rules and indexes** — point the Firebase CLI to your project and deploy them
   (indexes take a few minutes to build):
   ```bash
   npx firebase login
   npx firebase use --add        # choose your project
   npm run deploy:rules
   ```
5. **Demo data** (optional, recommended) — creates the public Demo Workspace: 8 members,
   3 sprints (completed with report / active / planned), 125 tasks with worklogs, comments and history.
   Firebase console → *Project settings → Service accounts → Generate new private key*, save it as
   `serviceAccount.json` in the project root (git-ignored — never commit it), then:
   ```bash
   npm run seed
   ```
   Re-running is safe (fixed document ids; real users who joined the demo team are kept).
6. **Start the app**
   ```bash
   npm run dev                   # http://localhost:5173
   ```
   The service worker (PWA) runs only in a production build: `npm run build && npm run preview`.

## Features (mapped to the grading criteria)

| Criterion | Where |
|---|---|
| Routing: nested routes, shared layouts, dynamic routes, 404 | `src/app/router.jsx` — MainLayout/AuthLayout/ProfileLayout, `/tasks/:taskId`, `/sprints/:sprintId`, `*` |
| Lazy loading (`React.lazy` + `Suspense`) | About, Dashboard, Sprints, Sprint details, Task details, Profile (+ tabs) |
| Primary entity with search / 5 filters / sort / pagination | `/tasks` — all in Firestore (`tasksService.getTasks`), URL-synced, numbered pages, page size 12/24/48; an exact key search ("WEB-12") is shown first |
| Item details | `/tasks/:id` — all fields with one-field inline editing (pencil), estimate vs spent bar, overdue highlight, worklogs, comments, history |
| Secondary entity CRUD | `/sprints` — create/edit in a modal, delete with confirmation, validation, toasts |
| Custom business feature | `/sprints/:id` — planning with capacity check → start → Kanban (drag & drop, keyboard) + log time → complete with report |
| Personalized features | Bookmarks with private notes (guests too at `/bookmarks`, merged on login), "My work", profile stats, preferences |
| Auth | Firebase email/password, validated signup, persistent session, redirect back after login |
| State management | Redux Toolkit: `auth`, `workspace`, `bookmarks`, `ui`; page data via `useFetch` |
| Custom hooks | `useFetch`, `useDebounce`, `useTaskQueryParams`, `useBookmarks`, `useSprintPlanning`, `useOnlineStatus`, `useAuth`, … |
| Caching | network-first reads + Firestore offline cache + in-memory TTL cache with invalidation |
| PWA | manifest, service worker, precache, runtime caching, `offline.html`, update prompt, online/offline indicator in the top bar |
| Security | `firestore.rules` (guest read-only, members-only writes, immutable fields, private user data) |
| Dashboard | `/dashboard` — Firestore aggregations, sprint filter, click-through to filtered lists |
| Test access | “I am a test user” button (Home / Login / Signup) — shared demo account with member rights |
| UX | light/dark theme (follows the OS on first visit), guest read-only hints, redirect notice on login, tab titles, mobile filters, keyboard support |

## API

There is no custom backend: the app talks to **Cloud Firestore** through service modules in
`src/services/` (every function returns a Promise), and `firestore.rules` enforces security on the
server. Full data model and every service function: **[docs/API.md](docs/API.md)**.

| Resource | Collection | Operations (service) |
|---|---|---|
| **Tasks** — primary entity, 125 records | `tasks` | list with search + 5 filters + sort + pagination (`getTasks`), details by id (`getTaskById`), create / edit / inline edit one field / delete, Kanban move |
| **Sprints** — secondary entity, full CRUD | `sprints` | `getSprints`, `getSprintById`, `createSprint`, `updateSprint`, `deleteSprint` |
| **Sprint planning** — business feature | `tasks` + `sprints` | `addTaskToSprint`, `removeTaskFromSprint`, `startSprint`, `completeSprint` (saves a report, unfinished tasks → backlog) |
| Worklogs, comments, history | `tasks/{id}/…` | log / delete time (updates `spentHours` in a transaction), comment CRUD, append-only change history |
| Bookmarks (personal) | `users/{uid}/bookmarks` | add / note / remove; guests in `localStorage`, merged on login |
| Teams | `teams`, `inviteCodes` | public Demo Workspace, create team, join by invite code |
| Dashboard | aggregations on `tasks` | `count()` / `sum()` by status, priority, assignee, overdue, active sprint |

**Task list query parameters** (synced with the URL):

| Param | Values |
|---|---|
| `q` | search in title and key (prefix match; an exact key like `WEB-12` is shown first) |
| `status` | `todo`, `in_progress`, `review`, `done` |
| `priority` | `low`, `medium`, `high`, `critical` |
| `type` | `task`, `bug`, `feature` |
| `assignee` | user id, `me`, `none` |
| `sprint` | sprint id, `backlog` |
| `sort` / `order` | `createdAt`, `dueDate`, `priorityRank`, `estimateHours` / `asc`, `desc` |
| `page` / `pageSize` | page number / `12`, `24`, `48` |

## Tech stack

React 19 + Vite · React Router · Redux Toolkit · Firebase Auth + Cloud Firestore ·
@dnd-kit · vite-plugin-pwa (Workbox) · CSS Modules · Firebase Hosting · GitHub Actions

## Deploy

### Automatically — GitHub Actions (`.github/workflows/deploy.yml`)
Every push to `main`: `npm ci` → lint → build → `firebase deploy` (Hosting + Firestore rules + indexes).
Pull requests only run lint + build.

Repository secrets (*Settings → Secrets and variables → Actions*):
- the six `VITE_FIREBASE_*` values from the table above;
- `FIREBASE_SERVICE_ACCOUNT` — the full JSON of a service account key. In Google Cloud IAM give that
  account the roles **Firebase Hosting Admin**, **Firebase Rules Admin**, **Cloud Datastore Index Admin**
  and **Service Usage Consumer** (or simply **Firebase Admin**).

### Manually
```bash
npx firebase login
npm run deploy          # build + hosting + rules + indexes
npm run deploy:rules    # only rules + indexes
```

Indexes take a few minutes to build after the first deploy (Firestore → Indexes).

## PWA — how to test

1. Open the **deployed** URL (or `npm run build && npm run preview`) in Chrome.
2. Install it: the install icon in the address bar → *Install*.
3. Open a few pages (tasks list, a task, a sprint) so they are cached.
4. DevTools → *Network* → **Offline**. Navigate: visited pages still work and show
   "Showing offline data"; an unvisited data page redirects to the in-app `/offline` page; a page
   never loaded at all shows `offline.html`. The header shows **Offline**.
5. Switch back **Online**: a "Back online" toast appears and data refreshes.
6. Lighthouse (DevTools → Lighthouse) on the deployed URL → check *Progressive Web App* / installability.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — structure, routing, state, hooks, caching, PWA, security
- [docs/API.md](docs/API.md) — Firestore data model and service functions

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | dev server |
| `npm run build` / `npm run preview` | production build / serve it locally (with service worker) |
| `npm run lint` | ESLint |
| `npm run seed` | seed demo data (needs `serviceAccount.json`) |
| `npm run deploy` | build + deploy everything to Firebase |
| `npm run generate-icons` | regenerate PWA icons from `public/logo.svg` |
