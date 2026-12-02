import { collection, doc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { docToObject, assertOnline } from './firestoreUtils'
import * as storage from './storageService'

/**
 * users/{uid}/bookmarks/{taskId} — PRIVATE (only the owner, see rules).
 * Guests keep the same objects in localStorage (through storageService).
 * @typedef {Object} Bookmark
 * @property {string} taskId
 * @property {string} teamId
 * @property {string} taskKey
 * @property {string} taskTitle    snapshot of the title when starred
 * @property {string} note         0–200 chars, private
 * @property {number} createdAt
 * @property {number} updatedAt
 */

const bookmarksCol = (uid) => collection(db, 'users', uid, 'bookmarks')

/** Builds a bookmark object from a task. */
export function bookmarkFromTask(task, note = '') {
  const now = Date.now()
  return {
    taskId: task.id,
    teamId: task.teamId,
    taskKey: task.key,
    taskTitle: task.title,
    note,
    createdAt: now,
    updatedAt: now,
  }
}

// ---------- signed-in user (Firestore) ----------

export async function getBookmarks(uid) {
  // getDocs uses the server when online and the offline cache otherwise.
  const snapshot = await getDocs(bookmarksCol(uid))
  return snapshot.docs.map((d) => docToObject(d))
}

export async function saveBookmark(uid, bookmark) {
  assertOnline()
  await setDoc(doc(bookmarksCol(uid), bookmark.taskId), {
    ...bookmark,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function updateBookmarkNote(uid, taskId, note) {
  assertOnline()
  await updateDoc(doc(bookmarksCol(uid), taskId), { note, updatedAt: serverTimestamp() })
}

export async function removeBookmark(uid, taskId) {
  assertOnline()
  await deleteDoc(doc(bookmarksCol(uid), taskId))
}

/** On login: copy guest bookmarks to Firestore (existing ones win), then clear the local copy. */
export async function mergeGuestBookmarks(uid) {
  const guest = getGuestBookmarks()
  if (guest.length === 0 || !navigator.onLine) return
  const existing = new Set((await getBookmarks(uid)).map((b) => b.taskId))
  const batch = writeBatch(db)
  for (const bookmark of guest) {
    if (!existing.has(bookmark.taskId)) {
      batch.set(doc(bookmarksCol(uid), bookmark.taskId), {
        ...bookmark,
        note: (bookmark.note || '').slice(0, 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    }
  }
  await batch.commit()
  storage.removeItem(storage.STORAGE_KEYS.guestBookmarks)
}

// ---------- guest (localStorage via storageService) ----------

export function getGuestBookmarks() {
  const value = storage.getItem(storage.STORAGE_KEYS.guestBookmarks, [])
  return Array.isArray(value) ? value : []
}

export function saveGuestBookmarks(bookmarks) {
  storage.setItem(storage.STORAGE_KEYS.guestBookmarks, bookmarks)
}
