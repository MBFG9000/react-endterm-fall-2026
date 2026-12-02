import {
  collection,
  doc,
  query,
  where,
  orderBy,
  limit,
  addDoc,
  updateDoc,
  writeBatch,
  getDocs,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from './firebase'
import { readDoc, readDocs, docToObject, toTimestamp, assertOnline } from './firestoreUtils'
import { setTaskSprint, invalidateTasks } from './tasksService'
import * as cache from './cache'
import { percent } from '../utils/formatters'

/**
 * sprints/{sprintId}
 * @typedef {Object} Sprint
 * @property {string} id
 * @property {string} teamId
 * @property {string} name             3–60 chars
 * @property {string} goal             0–200 chars
 * @property {number} startDate        ms
 * @property {number} endDate          ms, after startDate
 * @property {number} capacityHours    > 0
 * @property {'planned'|'active'|'completed'} status
 * @property {SprintReport|null} report
 * @property {string} createdBy
 * @property {number} createdAt
 * @property {number} updatedAt
 *
 * @typedef {Object} SprintReport
 * @property {number} totalTasks
 * @property {number} completedTasks
 * @property {number} plannedHours     sum of estimates
 * @property {number} spentHours       sum of logged hours
 * @property {number} completionRate   0–100 (%)
 * @property {number} completedAt
 */

const sprintsCol = collection(db, 'sprints')
const sprintRef = (id) => doc(db, 'sprints', id)

function invalidateSprints(sprintId) {
  cache.invalidate('sprints:')
  cache.invalidate('stats:')
  if (sprintId) cache.invalidate(`sprint:${sprintId}`)
}

/** All sprints of a team, newest first. */
export function getSprints(teamId) {
  return cache.cached(`sprints:${teamId}`, async () => {
    const { snapshot, fromCache } = await readDocs(
      query(sprintsCol, where('teamId', '==', teamId), orderBy('startDate', 'desc')),
    ).catch((error) => {
      if (error.code === 'offline') return { snapshot: { docs: [] }, fromCache: true }
      throw error
    })
    return { items: snapshot.docs.map(docToObject), fromCache }
  })
}

export function getSprintById(sprintId) {
  return cache.cached(`sprint:${sprintId}`, async () => {
    const { snapshot, fromCache } = await readDoc(sprintRef(sprintId))
    return { sprint: snapshot.exists() ? docToObject(snapshot) : null, fromCache }
  })
}

/** Live sprint document (status/report change while the page is open). */
export function subscribeToSprint(sprintId, onData, onError) {
  return onSnapshot(
    sprintRef(sprintId),
    (snapshot) => onData(snapshot.exists() ? docToObject(snapshot) : null, snapshot.metadata.fromCache),
    onError,
  )
}

function sprintFields(values) {
  return {
    name: values.name.trim(),
    goal: values.goal.trim(),
    startDate: toTimestamp(values.startDate),
    endDate: toTimestamp(values.endDate),
    capacityHours: Number(values.capacityHours),
  }
}

export async function createSprint(teamId, values, user) {
  assertOnline()
  const ref = await addDoc(sprintsCol, {
    ...sprintFields(values),
    teamId,
    status: 'planned',
    report: null,
    createdBy: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  invalidateSprints()
  return ref.id
}

export async function updateSprint(sprintId, values) {
  assertOnline()
  await updateDoc(sprintRef(sprintId), { ...sprintFields(values), updatedAt: serverTimestamp() })
  invalidateSprints(sprintId)
}

/** Only planned sprints can be deleted; their tasks go back to the backlog. */
export async function deleteSprint(sprint) {
  assertOnline()
  if (sprint.status !== 'planned') throw new Error('Only planned sprints can be deleted.')
  const tasksSnap = await getDocs(
    query(collection(db, 'tasks'), where('teamId', '==', sprint.teamId), where('sprintId', '==', sprint.id)),
  )
  const batch = writeBatch(db)
  tasksSnap.docs.forEach((taskDoc) => batch.update(taskDoc.ref, { sprintId: null, updatedAt: serverTimestamp() }))
  batch.delete(sprintRef(sprint.id))
  await batch.commit()
  invalidateSprints(sprint.id)
  invalidateTasks()
}

export function addTaskToSprint(task, sprint, user) {
  return setTaskSprint(task, sprint.id, user, { [sprint.id]: sprint.name })
}

export function removeTaskFromSprint(task, sprint, user) {
  return setTaskSprint(task, null, user, { [sprint.id]: sprint.name })
}

/** Business rule: only one active sprint per team. */
export async function startSprint(sprint) {
  assertOnline()
  const { snapshot } = await readDocs(
    query(sprintsCol, where('teamId', '==', sprint.teamId), where('status', '==', 'active'), limit(1)),
  ).catch((error) => {
    if (error.code === 'offline') return { snapshot: { docs: [] } }
    throw error
  })
  const other = snapshot.docs[0]
  if (other && other.id !== sprint.id) {
    throw new Error(`Sprint "${other.data().name}" is already active. Complete it first.`)
  }
  await updateDoc(sprintRef(sprint.id), { status: 'active', updatedAt: serverTimestamp() })
  invalidateSprints(sprint.id)
}

/** Pure function: report numbers from the sprint's tasks (used for preview and saving). */
export function calculateSprintReport(tasks) {
  const completed = tasks.filter((t) => t.status === 'done')
  const plannedHours = tasks.reduce((sum, t) => sum + (t.estimateHours || 0), 0)
  const spentHours = tasks.reduce((sum, t) => sum + (t.spentHours || 0), 0)
  return {
    totalTasks: tasks.length,
    completedTasks: completed.length,
    plannedHours: Math.round(plannedHours * 100) / 100,
    spentHours: Math.round(spentHours * 100) / 100,
    completionRate: percent(completed.length, tasks.length),
  }
}

/**
 * Completes a sprint in ONE batch:
 * saves the report, sets status 'completed', moves unfinished tasks back to the backlog.
 */
export async function completeSprint(sprint, tasks) {
  assertOnline()
  const report = calculateSprintReport(tasks)
  const batch = writeBatch(db)
  batch.update(sprintRef(sprint.id), {
    status: 'completed',
    report: { ...report, completedAt: serverTimestamp() },
    updatedAt: serverTimestamp(),
  })
  tasks
    .filter((t) => t.status !== 'done')
    .forEach((t) => batch.update(doc(db, 'tasks', t.id), { sprintId: null, updatedAt: serverTimestamp() }))
  await batch.commit()
  invalidateSprints(sprint.id)
  invalidateTasks()
  return report
}
