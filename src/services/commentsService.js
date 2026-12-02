import {
  collection,
  doc,
  query,
  orderBy,
  limit,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from './firebase'
import { readDocs, docToObject, assertOnline } from './firestoreUtils'
import * as cache from './cache'

/**
 * tasks/{taskId}/comments/{id}
 * @typedef {Object} Comment
 * @property {string} authorId     must equal the signed-in user (rules)
 * @property {string} authorName
 * @property {string} text         1–1000 chars
 * @property {number} createdAt
 * @property {number} updatedAt
 */

const commentsCol = (taskId) => collection(db, 'tasks', taskId, 'comments')

export function getComments(taskId) {
  return cache.cached(`comments:${taskId}`, async () => {
    const { snapshot, fromCache } = await readDocs(
      query(commentsCol(taskId), orderBy('createdAt', 'asc'), limit(100)),
    ).catch((error) => {
      if (error.code === 'offline') return { snapshot: { docs: [] }, fromCache: true }
      throw error
    })
    return { items: snapshot.docs.map(docToObject), fromCache }
  })
}

export async function addComment(taskId, user, text) {
  assertOnline()
  await addDoc(commentsCol(taskId), {
    authorId: user.uid,
    authorName: user.displayName || user.email,
    text: text.trim(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  cache.invalidate(`comments:${taskId}`)
}

export async function updateComment(taskId, commentId, text) {
  assertOnline()
  await updateDoc(doc(commentsCol(taskId), commentId), { text: text.trim(), updatedAt: serverTimestamp() })
  cache.invalidate(`comments:${taskId}`)
}

export async function deleteComment(taskId, commentId) {
  assertOnline()
  await deleteDoc(doc(commentsCol(taskId), commentId))
  cache.invalidate(`comments:${taskId}`)
}
