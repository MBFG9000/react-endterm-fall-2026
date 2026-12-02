import { collection, doc, query, orderBy, limit, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { readDocs, docToObject } from './firestoreUtils'
import * as cache from './cache'

/**
 * tasks/{taskId}/history/{id} — APPEND-ONLY change log (rules forbid update/delete).
 * @typedef {Object} HistoryEntry
 * @property {string} userId
 * @property {string} userName
 * @property {string} field    e.g. 'status', 'assignee', 'sprint'
 * @property {string} from     human readable old value
 * @property {string} to       human readable new value
 * @property {number} createdAt
 */

const historyCol = (taskId) => collection(db, 'tasks', taskId, 'history')

export function getHistory(taskId) {
  return cache.cached(`history:${taskId}`, async () => {
    const { snapshot, fromCache } = await readDocs(
      query(historyCol(taskId), orderBy('createdAt', 'desc'), limit(50)),
    ).catch((error) => {
      // A task with no history has nothing in the offline cache — that's fine.
      if (error.code === 'offline') return { snapshot: { docs: [] }, fromCache: true }
      throw error
    })
    return { items: snapshot.docs.map(docToObject), fromCache }
  })
}

/**
 * Adds history entries to an existing batch/transaction, so the change
 * and its history are saved together (all or nothing).
 */
export function addHistoryToBatch(batch, taskId, user, changes) {
  for (const change of changes) {
    batch.set(doc(historyCol(taskId)), {
      userId: user.uid,
      userName: user.displayName || user.email,
      field: change.field,
      from: String(change.from ?? '—'),
      to: String(change.to ?? '—'),
      createdAt: serverTimestamp(),
    })
  }
  cache.invalidate(`history:${taskId}`)
}
