# Data model & services API

There is no custom backend: the browser talks to **Cloud Firestore** directly through the
service files in `src/services/`. Security is enforced by `firestore.rules`.
All dates are Firestore `Timestamp`s in the database and **milliseconds (numbers)** in the app
(`firestoreUtils.toPlain` converts them).

## Collections

### `users/{uid}` — private (owner only)
| Field | Type | Notes |
|---|---|---|
| displayName | string | |
| email | string | |
| avatarUrl | string | empty → initials are shown |
| createdAt | timestamp | |
| teamIds | string[] | teams the user joined/created |
| preferences | `{ theme?: 'light'\|'dark', pageSize: 12\|24\|48 }` | theme on screen is per browser; the account value is used only in a browser without a saved choice |

### `users/{uid}/bookmarks/{taskId}` — private (owner only)
| Field | Type | Notes |
|---|---|---|
| taskId, teamId, taskKey | string | |
| taskTitle | string | snapshot of the title when starred |
| note | string | 0–200 chars (checked in rules) |
| createdAt, updatedAt | timestamp | |

Guests keep the same objects in `localStorage` (key `tt:guestBookmarks`, via `storageService`);
they are merged into Firestore on login.

### `teams/{teamId}`
| Field | Type | Notes |
|---|---|---|
| name | string | |
| key | string | task key prefix, e.g. `WEB` → `WEB-42` |
| ownerId | string | |
| isPublic | boolean | `true` only for the Demo Workspace (guests can read it) |
| members | `{ [uid]: { role, name, avatarUrl, joinCode? } }` | public profile info lives here, so `users/{uid}` stays private |
| memberIds | string[] | same uids — needed for `array-contains` queries and rules |
| taskCounter | number | last used task number (increased in a transaction) |
| inviteCode | string | private teams only; visible to members |
| createdAt | timestamp | |

### `inviteCodes/{code}` → `{ teamId }`
`get` allowed for signed-in users, `list` denied (codes can't be enumerated).

### `sprints/{sprintId}`
| Field | Type | Notes |
|---|---|---|
| teamId | string | |
| name | string | 3–60 |
| goal | string | 0–200 |
| startDate, endDate | timestamp | endDate > startDate |
| capacityHours | number | > 0 |
| status | `'planned' \| 'active' \| 'completed'` | one active sprint per team |
| report | `null \| { totalTasks, completedTasks, plannedHours, spentHours, completionRate, completedAt }` | saved on completion |
| createdBy | string | |
| createdAt, updatedAt | timestamp | |

### `tasks/{taskId}`
| Field | Type | Notes |
|---|---|---|
| teamId | string | |
| sprintId | string \| null | `null` = backlog |
| number, key | number, string | `42`, `WEB-42` |
| title | string | 3–120 |
| description | string | |
| status | `'todo' \| 'in_progress' \| 'review' \| 'done'` | = Kanban columns |
| priority, priorityRank | string, 1–4 | rank is used for sorting |
| type | `'task' \| 'bug' \| 'feature'` | |
| labels | string[] | |
| authorId | string | set on create, **never changes** (rules) |
| reporterId | string | defaults to author |
| assigneeId | string \| null | |
| assignee | `{ name, avatarUrl } \| null` | denormalized snapshot for lists |
| estimateHours, spentHours | number | spentHours only changes with worklogs (transaction) |
| dueDate | timestamp | required (sorting) |
| searchTokens | string[] | lowercase word prefixes of title + key |
| createdAt, updatedAt, closedAt | timestamp | closedAt set when moved to Done |

### Task subcollections
- `tasks/{id}/worklogs/{id}` — `userId, userName, hours (0.25–24), date, note, createdAt` + `taskId, taskKey, taskTitle, teamId` (so "My worklogs" can show the task).
- `tasks/{id}/comments/{id}` — `authorId, authorName, text (1–1000), createdAt, updatedAt`.
- `tasks/{id}/history/{id}` — `userId, userName, field, from, to, createdAt` — **append-only**.

## Services (`src/services`)

| File | Functions |
|---|---|
| `firebase.js` | `app`, `auth` (local persistence), `db` (persistent local cache) |
| `firestoreUtils.js` | `readDocs`, `readDoc` (network-first + cache fallback), `toPlain`, `toTimestamp`, `assertOnline`, `OfflineError`, `getErrorMessage` |
| `cache.js` | `get`, `set` (TTL 60 s), `cached(key, fetcher)` (TTL + in-flight dedupe), `invalidate(prefix)`, `clear` |
| `storageService.js` | `getItem`, `setItem`, `removeItem` — the only `localStorage` access |
| `authService.js` | `login`, `register`, `loginTestUser` (shared demo account, created on first use), `logout`, `subscribeToAuthChanges`, `getAuthErrorMessage` |
| `usersService.js` | `ensureUserProfile`, `getUserProfile`, `savePreferences`, `addTeamToProfile` |
| `teamsService.js` | `getMyTeams`, `getPublicTeams`, `getTeamById`, `ensureDemoMembership`, `createTeam`, `joinByCode`, `getMemberList` |
| `tasksService.js` | `getTasks(teamId, params, uid)`, `getTaskById`, `createTask`, `updateTask`, `updateTaskField` (inline edit of one field), `deleteTask`, `moveTask`, `setTaskSprint`, `subscribeToSprintTasks`, `subscribeToBacklog`, `getMyAssignedTasks`, `buildSearchTokens` |
| `sprintsService.js` | `getSprints`, `getSprintById`, `subscribeToSprint`, `createSprint`, `updateSprint`, `deleteSprint`, `addTaskToSprint`, `removeTaskFromSprint`, `startSprint`, `completeSprint`, `calculateSprintReport` |
| `worklogsService.js` | `getWorklogs`, `addWorklog` (transaction), `deleteWorklog` (transaction), `getMyRecentWorklogs`, `getMyHoursThisWeek` |
| `commentsService.js` | `getComments`, `addComment`, `updateComment`, `deleteComment` |
| `historyService.js` | `getHistory`, `addHistoryToBatch` |
| `bookmarksService.js` | `getBookmarks`, `saveBookmark`, `updateBookmarkNote`, `removeBookmark`, `mergeGuestBookmarks`, guest helpers |
| `statsService.js` | `getDashboardStats(teamId, sprintId, members)`, `getMyTaskStats` |

### `getTasks(teamId, params, uid)`
`params = { q, status, priority, type, assignee, sprint, sort, order, page, pageSize }`

1. `where('teamId','==',teamId)` + one `where(...)` per filter (`assignee: 'me'|'none'|uid`, `sprint: 'backlog'|id`).
2. Search: `where('searchTokens','array-contains', firstWord.toLowerCase())`.
3. `orderBy(sort, order)` + `limit(pageSize)` + `startAfter(cursor)` for pages > 1.
4. Total: `getCountFromServer` with the same filters → numbered pagination.
5. Page 1 + a query that looks like a task key (`WEB-12`): the exact task is loaded with
   `where('key','==',…)` and shown first (if it passes the other filters).
6. Returns `{ items, total, fromCache, outOfRange? }`.

URL ↔ params (`useTaskQueryParams`, `useSearchParams`): `?q=&status=&priority=&type=&assignee=&sprint=&sort=&order=&page=&pageSize=`.
`sort` ∈ `createdAt | dueDate | priorityRank | estimateHours`, `order` ∈ `asc | desc`, `pageSize` ∈ `12 | 24 | 48`.

### Write operations that must be atomic
| Operation | How |
|---|---|
| Create task (number + key) | transaction: read team → `taskCounter + 1` → create task |
| Kanban move | batch: task `status/updatedAt/closedAt` + history entry |
| Edit task | batch: task fields + one history entry per changed field |
| Inline edit (one field) | batch: that field (+ derived: `priorityRank`, `assignee`, `closedAt`) + one history entry |
| Log time / delete worklog | transaction: worklog + `spentHours` ± hours |
| Complete sprint | batch: sprint `status/report` + unfinished tasks `sprintId: null` |
| Delete sprint | batch: its tasks → backlog + delete sprint |
| Create team | batch: team + `inviteCodes/{code}` |
