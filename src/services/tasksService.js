import {
  collection,
  doc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  getCountFromServer,
  runTransaction,
  writeBatch,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from './firebase'
import { readDoc, readDocs, docToObject, toTimestamp, assertOnline } from './firestoreUtils'
import { addHistoryToBatch } from './historyService'
import { getMemberName } from './teamsService'
import * as cache from './cache'
import {
  ASSIGNEE_ME,
  ASSIGNEE_NONE,
  SPRINT_BACKLOG,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TASK_TYPES,
  labelOf,
  priorityRankOf,
} from '../utils/constants'
import { formatDate } from '../utils/formatters'
import { buildSearchTokens, normalizeSearchTerm } from '../utils/search'

/**
 * tasks/{taskId}
 * @typedef {Object} Task
 * @property {string} id
 * @property {string} teamId
 * @property {string|null} sprintId          null = backlog
 * @property {number} number                 e.g. 42
 * @property {string} key                    e.g. 'WEB-42'
 * @property {string} title                  3–120 chars
 * @property {string} description
 * @property {'todo'|'in_progress'|'review'|'done'} status
 * @property {'low'|'medium'|'high'|'critical'} priority
 * @property {1|2|3|4} priorityRank          for sorting by priority
 * @property {'task'|'bug'|'feature'} type
 * @property {string[]} labels
 * @property {string} authorId               set on create, never changes
 * @property {string} reporterId             defaults to author
 * @property {string|null} assigneeId
 * @property {{name: string, avatarUrl: string}|null} assignee   denormalized snapshot for display
 * @property {number} estimateHours
 * @property {number} spentHours             only changed by worklogs (transaction)
 * @property {number} dueDate                ms
 * @property {string[]} searchTokens         lowercase word prefixes of title + key
 * @property {number} createdAt
 * @property {number} updatedAt
 * @property {number|null} closedAt
 */

const tasksCol = collection(db, 'tasks')
const taskRef = (taskId) => doc(db, 'tasks', taskId)

// ---------- search ----------
// Token logic lives in utils/search.js (shared with the seed script).
export { buildSearchTokens, normalizeSearchTerm }

// ---------- list query (search / filters / sort / pagination) ----------

/** Turns URL params into Firestore `where` filters. ALL filtering happens in the database. */
function buildFilters(teamId, params, uid) {
  const filters = [where('teamId', '==', teamId)]
  if (params.status) filters.push(where('status', '==', params.status))
  if (params.priority) filters.push(where('priority', '==', params.priority))
  if (params.type) filters.push(where('type', '==', params.type))
  if (params.assignee === ASSIGNEE_NONE) filters.push(where('assigneeId', '==', null))
  else if (params.assignee === ASSIGNEE_ME) filters.push(where('assigneeId', '==', uid ?? '__nobody__'))
  else if (params.assignee) filters.push(where('assigneeId', '==', params.assignee))
  if (params.sprint === SPRINT_BACKLOG) filters.push(where('sprintId', '==', null))
  else if (params.sprint) filters.push(where('sprintId', '==', params.sprint))
  const term = normalizeSearchTerm(params.q)
  if (term) filters.push(where('searchTokens', 'array-contains', term))
  return filters
}

// Cursors per query: queryKey -> Map(pageNumber -> last document of that page).
const cursorsByQuery = new Map()

async function getStartCursor(queryKey, filters, ordering, page, pageSize) {
  if (page <= 1) return { cursor: null }
  const cursors = cursorsByQuery.get(queryKey)
  if (cursors?.has(page - 1)) return { cursor: cursors.get(page - 1) }
  // Missing (e.g. user opened ?page=4 directly): ONE query for everything before this page.
  const needed = (page - 1) * pageSize
  const { snapshot } = await readDocs(query(tasksCol, ...filters, ordering, limit(needed)))
  if (snapshot.size < needed) return { outOfRange: true }
  return { cursor: snapshot.docs[snapshot.size - 1] }
}

function rememberCursor(queryKey, page, snapshot) {
  if (snapshot.empty) return
  if (!cursorsByQuery.has(queryKey)) cursorsByQuery.set(queryKey, new Map())
  cursorsByQuery.get(queryKey).set(page, snapshot.docs[snapshot.size - 1])
}

async function countTasks(filters, countKey) {
  try {
    return await cache.cached(countKey, async () => (await getCountFromServer(query(tasksCol, ...filters))).data().count)
  } catch {
    return null // aggregations need the server; offline we just don't know the total
  }
}

/**
 * Loads one page of tasks.
 * @param {string} teamId
 * @param {{q, status, priority, type, assignee, sprint, sort, order, page, pageSize}} params
 * @param {string|undefined} uid   needed for "Assigned to me"
 * @returns {Promise<{items: Task[], total: number|null, fromCache: boolean, outOfRange?: boolean}>}
 */
export function getTasks(teamId, params, uid) {
  const filters = buildFilters(teamId, params, uid)
  const ordering = orderBy(params.sort, params.order)
  const filterKey = JSON.stringify([teamId, normalizeSearchTerm(params.q), params.status, params.priority,
    params.type, params.assignee === ASSIGNEE_ME ? uid : params.assignee, params.sprint])
  const queryKey = `${filterKey}|${params.sort}|${params.order}|${params.pageSize}`

  return cache.cached(`tasks:list:${queryKey}|${params.page}`, async () => {
    const totalPromise = countTasks(filters, `tasks:count:${filterKey}`)
    const start = await getStartCursor(queryKey, filters, ordering, params.page, params.pageSize)
    if (start.outOfRange) return { items: [], total: await totalPromise, fromCache: false, outOfRange: true }

    const pageQuery = query(
      tasksCol,
      ...filters,
      ordering,
      ...(start.cursor ? [startAfter(start.cursor)] : []),
      limit(params.pageSize),
    )
    const [result, exact] = await Promise.all([readDocs(pageQuery), findExactKey(teamId, params)])
    rememberCursor(queryKey, params.page, result.snapshot)
    let items = result.snapshot.docs.map(docToObject)
    // Searching "WEB-12" should show WEB-12 first, not after WEB-120…WEB-125.
    if (exact && filtersAllow(exact, params, uid)) {
      items = [exact, ...items.filter((t) => t.id !== exact.id)].slice(0, params.pageSize)
    }
    return {
      items,
      total: await totalPromise,
      fromCache: result.fromCache,
    }
  })
}

const KEY_RE = /^[a-z]{2,5}-\d+$/i

/** Page 1 + a search that looks like a task key → load that exact task (or null). */
async function findExactKey(teamId, params) {
  const q = (params.q || '').trim()
  if (params.page !== 1 || !KEY_RE.test(q)) return null
  try {
    const { snapshot } = await readDocs(
      query(tasksCol, where('teamId', '==', teamId), where('key', '==', q.toUpperCase()), limit(1)),
    )
    return snapshot.empty ? null : docToObject(snapshot.docs[0])
  } catch {
    return null // a nice-to-have: never break the list because of it
  }
}

// The exact match is shown only if it also passes the other active filters.
function filtersAllow(task, params, uid) {
  if (params.status && task.status !== params.status) return false
  if (params.priority && task.priority !== params.priority) return false
  if (params.type && task.type !== params.type) return false
  if (params.assignee) {
    const assignee = params.assignee === ASSIGNEE_ME ? uid : params.assignee === ASSIGNEE_NONE ? null : params.assignee
    if ((task.assigneeId ?? null) !== assignee) return false
  }
  if (params.sprint) {
    const sprint = params.sprint === SPRINT_BACKLOG ? null : params.sprint
    if ((task.sprintId ?? null) !== sprint) return false
  }
  return true
}

/** Clears every cached list/count/cursor after a change. */
export function invalidateTasks(taskId) {
  cache.invalidate('tasks:')
  cache.invalidate('stats:')
  cache.invalidate('my:')
  cursorsByQuery.clear()
  if (taskId) cache.invalidate(`task:${taskId}`)
}

// ---------- single task ----------

/** @returns {Promise<{task: Task|null, fromCache: boolean}>} */
export function getTaskById(taskId) {
  return cache.cached(`task:${taskId}`, async () => {
    const { snapshot, fromCache } = await readDoc(taskRef(taskId))
    return { task: snapshot.exists() ? docToObject(snapshot) : null, fromCache }
  })
}

function assigneeSnapshot(team, assigneeId) {
  if (!assigneeId) return null
  const member = team.members?.[assigneeId]
  return { name: member?.name || 'Unknown user', avatarUrl: member?.avatarUrl || '' }
}

/** Form values -> Firestore fields (shared by create and update). */
function fieldsFromValues(values, team) {
  return {
    title: values.title.trim(),
    description: values.description.trim(),
    status: values.status,
    priority: values.priority,
    priorityRank: priorityRankOf(values.priority),
    type: values.type,
    labels: values.labels,
    assigneeId: values.assigneeId || null,
    assignee: assigneeSnapshot(team, values.assigneeId),
    reporterId: values.reporterId,
    sprintId: values.sprintId || null,
    estimateHours: Number(values.estimateHours),
    dueDate: toTimestamp(values.dueDate),
  }
}

/**
 * Creates a task. A transaction increases team.taskCounter and creates the task
 * together, so two people can never get the same number (WEB-42).
 */
export async function createTask(team, values, user) {
  assertOnline()
  const teamRef = doc(db, 'teams', team.id)
  const newRef = doc(tasksCol)
  await runTransaction(db, async (tx) => {
    const teamSnap = await tx.get(teamRef)
    const number = (teamSnap.data().taskCounter || 0) + 1
    const key = `${teamSnap.data().key}-${number}`
    const fields = fieldsFromValues({ ...values, reporterId: values.reporterId || user.uid }, team)
    tx.update(teamRef, { taskCounter: number })
    tx.set(newRef, {
      ...fields,
      teamId: team.id,
      number,
      key,
      authorId: user.uid,
      spentHours: 0,
      searchTokens: buildSearchTokens(fields.title, key),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      closedAt: fields.status === 'done' ? serverTimestamp() : null,
    })
  })
  invalidateTasks()
  return newRef.id
}

// How each field is shown in the history log.
function describe(field, value, context) {
  if (value === null || value === undefined || value === '') return '—'
  switch (field) {
    case 'status':
      return labelOf(TASK_STATUSES, value)
    case 'priority':
      return labelOf(TASK_PRIORITIES, value)
    case 'type':
      return labelOf(TASK_TYPES, value)
    case 'assigneeId':
    case 'reporterId':
      return getMemberName(context.team, value)
    case 'sprintId':
      return context.sprintNames?.[value] || 'Sprint'
    case 'dueDate':
      return formatDate(value)
    case 'labels':
      return value.join(', ') || '—'
    case 'description':
      return '(text)'
    default:
      return value
  }
}

const HISTORY_FIELDS = {
  title: 'title',
  description: 'description',
  status: 'status',
  priority: 'priority',
  type: 'type',
  labels: 'labels',
  assigneeId: 'assignee',
  reporterId: 'reporter',
  sprintId: 'sprint',
  estimateHours: 'estimate',
  dueDate: 'due date',
}

/** Saves the edit form. Every changed field also gets a history entry (same batch). */
export async function updateTask(task, values, user, context) {
  assertOnline()
  const fields = fieldsFromValues(values, context.team)
  const before = { ...task }
  const after = { ...fields, dueDate: fields.dueDate.toMillis() }

  const changes = []
  for (const [field, label] of Object.entries(HISTORY_FIELDS)) {
    // Dates are compared by day (the form only knows the day, not the exact time).
    const normalize = (value) => (field === 'dueDate' ? formatDate(value) : JSON.stringify(value ?? null))
    const changed = normalize(before[field]) !== normalize(after[field])
    if (changed) {
      changes.push({ field: label, from: describe(field, before[field], context), to: describe(field, after[field], context) })
    }
  }

  const batch = writeBatch(db)
  batch.update(taskRef(task.id), {
    ...fields,
    searchTokens: buildSearchTokens(fields.title, task.key),
    updatedAt: serverTimestamp(),
    closedAt: closedAtFor(task.status, fields.status, task.closedAt),
  })
  addHistoryToBatch(batch, task.id, user, changes)
  await batch.commit()
  invalidateTasks(task.id)
}

/**
 * Inline edit from the task page: changes ONE field (+ its derived fields) and
 * writes one history entry, in one batch. Nothing is written if the value didn't change.
 * field: 'status' | 'priority' | 'assigneeId' | 'reporterId' | 'sprintId' | 'estimateHours' | 'dueDate'
 */
export async function updateTaskField(task, field, value, user, context) {
  assertOnline()
  const update = {}
  switch (field) {
    case 'status':
      update.status = value
      update.closedAt = closedAtFor(task.status, value, task.closedAt)
      break
    case 'priority':
      update.priority = value
      update.priorityRank = priorityRankOf(value)
      break
    case 'assigneeId':
      update.assigneeId = value || null
      update.assignee = assigneeSnapshot(context.team, value)
      break
    case 'reporterId':
      update.reporterId = value
      break
    case 'sprintId':
      update.sprintId = value || null
      break
    case 'estimateHours':
      update.estimateHours = Number(value)
      break
    case 'dueDate':
      update.dueDate = toTimestamp(value)
      break
    default:
      throw new Error(`Field "${field}" can't be edited inline.`)
  }

  const after = field === 'dueDate' ? update.dueDate.toMillis() : update[field]
  const normalize = (v) => (field === 'dueDate' ? formatDate(v) : JSON.stringify(v ?? null))
  if (normalize(task[field]) === normalize(after)) return false

  const batch = writeBatch(db)
  batch.update(taskRef(task.id), { ...update, updatedAt: serverTimestamp() })
  addHistoryToBatch(batch, task.id, user, [
    { field: HISTORY_FIELDS[field], from: describe(field, task[field], context), to: describe(field, after, context) },
  ])
  await batch.commit()
  invalidateTasks(task.id)
  return true
}

// Set closedAt when a task becomes Done, clear it when it is reopened.
function closedAtFor(oldStatus, newStatus, oldClosedAt) {
  if (newStatus === 'done' && oldStatus !== 'done') return serverTimestamp()
  if (newStatus !== 'done') return null
  return toTimestamp(oldClosedAt)
}

export async function deleteTask(taskId) {
  assertOnline()
  // Subcollections (worklogs/comments/history) stay orphaned; nothing reads them without the task.
  await deleteDoc(taskRef(taskId))
  invalidateTasks(taskId)
}

/**
 * Kanban move: status + updatedAt + closedAt + a history entry in ONE batch.
 */
export async function moveTask(task, newStatus, user) {
  assertOnline()
  const batch = writeBatch(db)
  batch.update(taskRef(task.id), {
    status: newStatus,
    updatedAt: serverTimestamp(),
    closedAt: closedAtFor(task.status, newStatus, task.closedAt),
  })
  addHistoryToBatch(batch, task.id, user, [
    { field: 'status', from: labelOf(TASK_STATUSES, task.status), to: labelOf(TASK_STATUSES, newStatus) },
  ])
  await batch.commit()
  invalidateTasks(task.id)
}

/** Moves a task into a sprint (sprintId) or back to the backlog (null), with history. */
export async function setTaskSprint(task, sprintId, user, sprintNames = {}) {
  assertOnline()
  const batch = writeBatch(db)
  batch.update(taskRef(task.id), { sprintId, updatedAt: serverTimestamp() })
  addHistoryToBatch(batch, task.id, user, [
    {
      field: 'sprint',
      from: task.sprintId ? sprintNames[task.sprintId] || 'Sprint' : 'Backlog',
      to: sprintId ? sprintNames[sprintId] || 'Sprint' : 'Backlog',
    },
  ])
  await batch.commit()
  invalidateTasks(task.id)
}

// ---------- real-time (sprint page) ----------

/** Live list of a sprint's tasks. Returns unsubscribe. */
export function subscribeToSprintTasks(teamId, sprintId, onData, onError) {
  const q = query(tasksCol, where('teamId', '==', teamId), where('sprintId', '==', sprintId))
  return onSnapshot(
    q,
    (snapshot) => onData(snapshot.docs.map(docToObject), snapshot.metadata.fromCache),
    onError,
  )
}

/** Live backlog (tasks without a sprint), most important first. */
export function subscribeToBacklog(teamId, onData, onError) {
  const q = query(
    tasksCol,
    where('teamId', '==', teamId),
    where('sprintId', '==', null),
    orderBy('priorityRank', 'desc'),
    limit(100),
  )
  return onSnapshot(q, (snapshot) => onData(snapshot.docs.map(docToObject)), onError)
}

// ---------- personal ----------

/** Open + done tasks assigned to me in a team, nearest due date first. */
export function getMyAssignedTasks(teamId, uid) {
  return cache.cached(`my:assigned:${teamId}:${uid}`, async () => {
    const q = query(
      tasksCol,
      where('teamId', '==', teamId),
      where('assigneeId', '==', uid),
      orderBy('dueDate', 'asc'),
      limit(30),
    )
    const { snapshot, fromCache } = await readDocs(q)
    return { items: snapshot.docs.map(docToObject), fromCache }
  })
}
