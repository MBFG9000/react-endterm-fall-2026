/**
 * Seeds Firestore with the public Demo Workspace:
 * 8 demo members, 3 sprints (completed + report / active / planned),
 * 125 tasks with worklogs, comments and history.
 *
 * Run ONCE, locally, with a service account (Admin SDK bypasses security rules):
 *   1. Firebase console → Project settings → Service accounts → Generate new private key
 *   2. Save the file as ./serviceAccount.json (git-ignored) or set GOOGLE_APPLICATION_CREDENTIALS
 *   3. npm run seed
 *
 * Safe to run again: it uses fixed ids (demo-task-001...), so documents are overwritten,
 * and real users who already joined the demo team are kept.
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { initializeApp, cert, applicationDefault } from 'firebase-admin/app'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'
import { buildSearchTokens } from '../src/utils/search.js'
import { priorityRankOf } from '../src/utils/constants.js'

// ---------- connect ----------

const keyPath = resolve(process.env.GOOGLE_APPLICATION_CREDENTIALS || 'serviceAccount.json')
if (!existsSync(keyPath)) {
  console.error(`Service account key not found at ${keyPath}.\nSee the comment at the top of scripts/seed.mjs.`)
  process.exit(1)
}
const serviceAccount = JSON.parse(readFileSync(keyPath, 'utf8'))
initializeApp({ credential: process.env.GOOGLE_APPLICATION_CREDENTIALS ? applicationDefault() : cert(serviceAccount) })
const db = getFirestore()

// ---------- deterministic "random" (same data on every run) ----------

let seed = 42
function random() {
  // mulberry32
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = (list) => list[Math.floor(random() * list.length)]
const between = (min, max) => min + Math.floor(random() * (max - min + 1))
const chance = (p) => random() < p

const DAY = 24 * 3600 * 1000
const NOW = Date.now()
const ts = (ms) => Timestamp.fromMillis(Math.round(ms))

// ---------- demo data ----------

const TEAM_ID = 'demo-workspace'
const TEAM_KEY = 'WEB'

const MEMBERS = [
  { uid: 'demo-anna', name: 'Anna Petrova', role: 'owner' },
  { uid: 'demo-ben', name: 'Ben Carter', role: 'admin' },
  { uid: 'demo-chen', name: 'Chen Wei', role: 'member' },
  { uid: 'demo-dana', name: 'Dana Iskakova', role: 'member' },
  { uid: 'demo-emil', name: 'Emil Novak', role: 'member' },
  { uid: 'demo-farida', name: 'Farida Nurlanovna', role: 'member' },
  { uid: 'demo-george', name: 'George Miller', role: 'member' },
  { uid: 'demo-hana', name: 'Hana Sato', role: 'member' },
]

const SPRINTS = [
  { id: 'demo-sprint-1', name: 'Sprint 1 — Foundations', goal: 'Auth, layout and the first task list.', start: -35, end: -21, capacity: 120, status: 'completed' },
  { id: 'demo-sprint-2', name: 'Sprint 2 — Board & Search', goal: 'Kanban board, search and filters.', start: -7, end: 7, capacity: 140, status: 'active' },
  { id: 'demo-sprint-3', name: 'Sprint 3 — Reports & PWA', goal: 'Dashboard, sprint reports and offline mode.', start: 8, end: 22, capacity: 120, status: 'planned' },
]

const VERBS = ['Add', 'Fix', 'Refactor', 'Improve', 'Design', 'Test', 'Document', 'Optimize', 'Implement', 'Review']
const OBJECTS = [
  'login form validation', 'signup page', 'password reset flow', 'task list pagination', 'search by title',
  'Kanban drag and drop', 'sprint capacity meter', 'dashboard stat cards', 'workload chart', 'dark theme',
  'offline banner', 'service worker caching', 'profile settings', 'invite codes', 'team switcher',
  'task details layout', 'comments section', 'worklog form', 'history timeline', 'bookmarks page',
  'mobile navigation', 'toast notifications', 'error boundary', 'Firestore security rules', 'composite indexes',
  'priority sorting', 'due date reminders', 'API documentation', 'accessibility of forms', 'keyboard shortcuts',
]
const LABELS = ['frontend', 'backend', 'ui', 'ux', 'auth', 'api', 'pwa', 'perf', 'a11y', 'docs', 'tests', 'security']
const PRIORITIES = ['low', 'medium', 'medium', 'high', 'high', 'critical']
const TYPES = ['task', 'task', 'feature', 'bug']
const ESTIMATES = [1, 2, 3, 4, 5, 6, 8, 13]
const COMMENTS = [
  'I can take this one.', 'Blocked by the API change, waiting for review.', 'Added screenshots to the PR.',
  'Looks good to me 👍', 'Can we split this into two tasks?', 'Moved the deadline after the standup.',
  'Found an edge case with empty lists.', 'Done on my side, please check.', 'Let’s discuss this in the planning.',
]
const STATUS_LABEL = { todo: 'To Do', in_progress: 'In Progress', review: 'Review', done: 'Done' }

/** How many tasks go where, and which statuses they get. */
function planTasks() {
  const plan = []
  // Completed sprint: 20 done stay in it, 4 unfinished were moved back to the backlog.
  for (let i = 0; i < 20; i++) plan.push({ sprint: SPRINTS[0], status: 'done' })
  for (let i = 0; i < 4; i++) plan.push({ sprint: null, wasIn: SPRINTS[0], status: pick(['todo', 'in_progress']) })
  // Active sprint: a mix of all columns.
  const activeStatuses = ['todo', 'todo', 'in_progress', 'in_progress', 'review', 'done', 'done']
  for (let i = 0; i < 30; i++) plan.push({ sprint: SPRINTS[1], status: activeStatuses[i % activeStatuses.length] })
  // Planned sprint: everything still to do.
  for (let i = 0; i < 14; i++) plan.push({ sprint: SPRINTS[2], status: 'todo' })
  // Backlog.
  for (let i = 0; i < 57; i++) plan.push({ sprint: null, status: pick(['todo', 'todo', 'todo', 'in_progress', 'review', 'done']) })
  return plan
}

function buildTasks() {
  const tasks = []
  planTasks().forEach((slot, index) => {
    const number = index + 1
    const key = `${TEAM_KEY}-${number}`
    const title = `${pick(VERBS)} ${pick(OBJECTS)}`
    const priority = pick(PRIORITIES)
    const author = pick(MEMBERS)
    const assignee = chance(0.88) ? pick(MEMBERS) : null
    const sprintForDates = slot.sprint || slot.wasIn
    const createdAt = sprintForDates
      ? NOW + (sprintForDates.start - between(1, 10)) * DAY
      : NOW - between(1, 60) * DAY
    // Due dates: around the sprint end, or random for backlog. Some end up in the past -> overdue.
    const dueDate = sprintForDates
      ? NOW + (sprintForDates.end + between(-4, 2)) * DAY
      : NOW + between(-15, 40) * DAY
    const estimateHours = pick(ESTIMATES)
    const updatedAt = Math.min(NOW, createdAt + between(1, 20) * DAY)
    tasks.push({
      id: `demo-task-${String(number).padStart(3, '0')}`,
      slot,
      data: {
        teamId: TEAM_ID,
        sprintId: slot.sprint?.id ?? null,
        number,
        key,
        title,
        description: `${title}.\n\nAcceptance criteria:\n- works on mobile and desktop\n- covered by a quick manual test\n- no console errors`,
        status: slot.status,
        priority,
        priorityRank: priorityRankOf(priority),
        type: pick(TYPES),
        labels: [...new Set([pick(LABELS), ...(chance(0.5) ? [pick(LABELS)] : [])])],
        authorId: author.uid,
        reporterId: chance(0.8) ? author.uid : pick(MEMBERS).uid,
        assigneeId: assignee?.uid ?? null,
        assignee: assignee ? { name: assignee.name, avatarUrl: '' } : null,
        estimateHours,
        spentHours: 0, // filled from worklogs below
        dueDate: ts(dueDate),
        searchTokens: buildSearchTokens(title, key),
        createdAt: ts(createdAt),
        updatedAt: ts(updatedAt),
        closedAt: slot.status === 'done' ? ts(updatedAt) : null,
      },
      createdAtMs: createdAt,
    })
  })
  return tasks
}

function buildSubcollections(task) {
  const worklogs = []
  const comments = []
  const history = []
  const { status, estimateHours } = task.data
  const worker = MEMBERS.find((m) => m.uid === task.data.assigneeId) || pick(MEMBERS)

  // Worklogs for work that has started.
  if (status !== 'todo') {
    const count = between(1, 3)
    const target = status === 'done' ? estimateHours * (0.7 + random() * 0.6) : estimateHours * random() * 0.8
    for (let i = 0; i < count; i++) {
      const hours = Math.max(0.25, Math.round(((target / count) * 4)) / 4)
      worklogs.push({
        userId: worker.uid,
        userName: worker.name,
        hours: Math.min(hours, 24),
        date: ts(Math.min(NOW, task.createdAtMs + (i + 1) * 2 * DAY)),
        note: pick(['Implementation', 'Code review fixes', 'Testing', 'Pairing session', '']),
        createdAt: ts(Math.min(NOW, task.createdAtMs + (i + 1) * 2 * DAY)),
        taskId: task.id,
        taskKey: task.data.key,
        taskTitle: task.data.title,
        teamId: TEAM_ID,
      })
    }
  }

  if (chance(0.35)) {
    for (let i = 0; i < between(1, 3); i++) {
      const author = pick(MEMBERS)
      const at = ts(Math.min(NOW, task.createdAtMs + (i + 1) * DAY))
      comments.push({ authorId: author.uid, authorName: author.name, text: pick(COMMENTS), createdAt: at, updatedAt: at })
    }
  }

  // History: the path the task took to its current status.
  const path = ['todo', 'in_progress', 'review', 'done']
  const steps = path.indexOf(status)
  for (let i = 1; i <= steps; i++) {
    history.push({
      userId: worker.uid,
      userName: worker.name,
      field: 'status',
      from: STATUS_LABEL[path[i - 1]],
      to: STATUS_LABEL[path[i]],
      createdAt: ts(Math.min(NOW, task.createdAtMs + i * 1.5 * DAY)),
    })
  }
  if (task.slot.wasIn) {
    history.push({
      userId: MEMBERS[0].uid,
      userName: MEMBERS[0].name,
      field: 'sprint',
      from: task.slot.wasIn.name,
      to: 'Backlog',
      createdAt: ts(NOW + task.slot.wasIn.end * DAY),
    })
  }
  return { worklogs, comments, history }
}

// ---------- write ----------

/** Firestore batches hold max 500 writes; we flush every 400. */
function createWriter() {
  let batch = db.batch()
  let count = 0
  let total = 0
  return {
    async set(ref, data) {
      batch.set(ref, data)
      count++
      total++
      if (count >= 400) {
        await batch.commit()
        batch = db.batch()
        count = 0
      }
    },
    async flush() {
      if (count > 0) await batch.commit()
      return total
    },
  }
}

async function main() {
  console.log('Seeding project:', serviceAccount.project_id)
  const writer = createWriter()
  const teamRef = db.collection('teams').doc(TEAM_ID)

  // Keep real users who already joined the demo team.
  const existing = await teamRef.get()
  const existingMembers = existing.exists ? existing.data().members || {} : {}
  const members = { ...existingMembers }
  for (const m of MEMBERS) members[m.uid] = { role: m.role, name: m.name, avatarUrl: '' }

  const tasks = buildTasks()
  const sprintTasks = new Map(SPRINTS.map((s) => [s.id, []]))

  for (const task of tasks) {
    const { worklogs, comments, history } = buildSubcollections(task)
    task.data.spentHours = Math.round(worklogs.reduce((sum, w) => sum + w.hours, 0) * 100) / 100
    const taskRef = db.collection('tasks').doc(task.id)
    await writer.set(taskRef, task.data)
    for (const [i, w] of worklogs.entries()) await writer.set(taskRef.collection('worklogs').doc(`w${i + 1}`), w)
    for (const [i, c] of comments.entries()) await writer.set(taskRef.collection('comments').doc(`c${i + 1}`), c)
    for (const [i, h] of history.entries()) await writer.set(taskRef.collection('history').doc(`h${i + 1}`), h)
    const sprintOfTask = task.slot.sprint || task.slot.wasIn
    if (sprintOfTask) sprintTasks.get(sprintOfTask.id).push(task.data)
  }

  for (const s of SPRINTS) {
    let report = null
    if (s.status === 'completed') {
      const list = sprintTasks.get(s.id)
      const done = list.filter((t) => t.status === 'done').length
      report = {
        totalTasks: list.length,
        completedTasks: done,
        plannedHours: list.reduce((sum, t) => sum + t.estimateHours, 0),
        spentHours: Math.round(list.reduce((sum, t) => sum + t.spentHours, 0) * 100) / 100,
        completionRate: Math.round((done / list.length) * 100),
        completedAt: ts(NOW + s.end * DAY),
      }
    }
    await writer.set(db.collection('sprints').doc(s.id), {
      teamId: TEAM_ID,
      name: s.name,
      goal: s.goal,
      startDate: ts(NOW + s.start * DAY),
      endDate: ts(NOW + s.end * DAY),
      capacityHours: s.capacity,
      status: s.status,
      report,
      createdBy: MEMBERS[0].uid,
      createdAt: ts(NOW + (s.start - 3) * DAY),
      updatedAt: ts(NOW),
    })
  }

  await writer.set(teamRef, {
    name: 'Demo Workspace',
    key: TEAM_KEY,
    ownerId: MEMBERS[0].uid,
    isPublic: true,
    members,
    memberIds: Object.keys(members),
    // Never go below a counter that real users already used.
    taskCounter: Math.max(tasks.length, existing.exists ? existing.data().taskCounter || 0 : 0),
    createdAt: existing.exists ? existing.data().createdAt : ts(NOW - 60 * DAY),
  })

  const total = await writer.flush()
  const overdue = tasks.filter((t) => t.data.status !== 'done' && t.data.dueDate.toMillis() < NOW).length
  console.log(`Done: ${tasks.length} tasks (${overdue} overdue), ${SPRINTS.length} sprints, ${total} documents written.`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
