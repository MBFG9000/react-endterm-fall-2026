import {
  collection,
  collectionGroup,
  doc,
  query,
  where,
  orderBy,
  limit,
  runTransaction,
  getAggregateFromServer,
  sum,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore'
import { db } from './firebase'
import { readDocs, docToObject, toTimestamp, assertOnline } from './firestoreUtils'
import { invalidateTasks } from './tasksService'
import * as cache from './cache'
import { startOfWeek } from '../utils/formatters'

/**
 * tasks/{taskId}/worklogs/{id}
 * @typedef {Object} Worklog
 * @property {string} userId     must equal the signed-in user (rules)
 * @property {string} userName
 * @property {number} hours      0.25–24
 * @property {number} date       ms — the day the work was done
 * @property {string} note
 * @property {number} createdAt
 * @property {string} taskId     extra copies so "My worklogs" can show the task
 * @property {string} taskKey
 * @property {string} taskTitle
 * @property {string} teamId
 */

const worklogsCol = (taskId) => collection(db, 'tasks', taskId, 'worklogs')

export function getWorklogs(taskId) {
  return cache.cached(`worklogs:${taskId}`, async () => {
    const { snapshot, fromCache } = await readDocs(
      query(worklogsCol(taskId), orderBy('date', 'desc'), limit(50)),
    ).catch((error) => {
      if (error.code === 'offline') return { snapshot: { docs: [] }, fromCache: true }
      throw error
    })
    return { items: snapshot.docs.map(docToObject), fromCache }
  })
}

const round = (n) => Math.round(n * 100) / 100

/**
 * Logs time: creates the worklog AND increases task.spentHours in one transaction,
 * so the total can never get out of sync with the worklogs.
 */
export async function addWorklog(task, user, { hours, date, note }) {
  assertOnline()
  const taskRef = doc(db, 'tasks', task.id)
  const worklogRef = doc(worklogsCol(task.id))
  await runTransaction(db, async (tx) => {
    const taskSnap = await tx.get(taskRef)
    if (!taskSnap.exists()) throw new Error('This task no longer exists.')
    const spent = taskSnap.data().spentHours || 0
    tx.set(worklogRef, {
      userId: user.uid,
      userName: user.displayName || user.email,
      hours: Number(hours),
      date: toTimestamp(date),
      note: note.trim(),
      createdAt: serverTimestamp(),
      taskId: task.id,
      taskKey: task.key,
      taskTitle: task.title,
      teamId: task.teamId,
    })
    tx.update(taskRef, { spentHours: round(spent + Number(hours)), updatedAt: serverTimestamp() })
  })
  cache.invalidate(`worklogs:${task.id}`)
  invalidateTasks(task.id)
}

/** Deletes my worklog and subtracts its hours (transaction). */
export async function deleteWorklog(task, worklog) {
  assertOnline()
  const taskRef = doc(db, 'tasks', task.id)
  await runTransaction(db, async (tx) => {
    const taskSnap = await tx.get(taskRef)
    const spent = taskSnap.exists() ? taskSnap.data().spentHours || 0 : 0
    tx.delete(doc(worklogsCol(task.id), worklog.id))
    if (taskSnap.exists()) {
      tx.update(taskRef, { spentHours: Math.max(0, round(spent - worklog.hours)), updatedAt: serverTimestamp() })
    }
  })
  cache.invalidate(`worklogs:${task.id}`)
  invalidateTasks(task.id)
}

/** My latest worklogs across all tasks (collection group query). */
export function getMyRecentWorklogs(uid) {
  return cache.cached(`my:worklogs:${uid}`, async () => {
    const q = query(collectionGroup(db, 'worklogs'), where('userId', '==', uid), orderBy('date', 'desc'), limit(20))
    const { snapshot, fromCache } = await readDocs(q).catch((error) => {
      if (error.code === 'offline') return { snapshot: { docs: [] }, fromCache: true }
      throw error
    })
    return { items: snapshot.docs.map(docToObject), fromCache }
  })
}

/** Sum of my hours since Monday (Firestore sum() aggregation). */
export function getMyHoursThisWeek(uid) {
  return cache.cached(`my:hoursWeek:${uid}`, async () => {
    const q = query(
      collectionGroup(db, 'worklogs'),
      where('userId', '==', uid),
      where('date', '>=', Timestamp.fromMillis(startOfWeek())),
    )
    const snapshot = await getAggregateFromServer(q, { hours: sum('hours') })
    return snapshot.data().hours || 0
  })
}
