import {
  Timestamp,
  getDocFromServer,
  getDocFromCache,
  getDocsFromServer,
  getDocsFromCache,
} from 'firebase/firestore'

// Shared helpers used by every service.

/** Thrown when we are offline and the data was never cached. Pages redirect to /offline. */
export class OfflineError extends Error {
  constructor(message = 'This data is not available offline.') {
    super(message)
    this.code = 'offline'
  }
}

export function isOfflineError(error) {
  return error?.code === 'offline'
}

// Firestore says "unavailable" when it cannot reach the server.
function isNetworkError(error) {
  return error?.code === 'unavailable' || !navigator.onLine
}

/** Mutations need the server (transactions fail offline, writes would hang). */
export function assertOnline() {
  if (!navigator.onLine) {
    throw new Error('You are offline. Changes need an internet connection.')
  }
}

/**
 * Converts Firestore values into plain JS for React/Redux:
 * Timestamp -> milliseconds number (nested objects and arrays too).
 */
export function toPlain(value) {
  if (value instanceof Timestamp) return value.toMillis()
  if (Array.isArray(value)) return value.map(toPlain)
  if (value && typeof value === 'object') {
    const result = {}
    for (const [key, inner] of Object.entries(value)) result[key] = toPlain(inner)
    return result
  }
  return value
}

/** DocumentSnapshot -> { id, ...plainData } */
export function docToObject(snapshot) {
  return { id: snapshot.id, ...toPlain(snapshot.data()) }
}

/** milliseconds / 'YYYY-MM-DD' / Date -> Firestore Timestamp (or null) */
export function toTimestamp(value) {
  if (value === null || value === undefined || value === '') return null
  if (value instanceof Timestamp) return value
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    // Date inputs give 'YYYY-MM-DD'; use local noon so time zones don't shift the day.
    const [y, m, d] = value.split('-').map(Number)
    return Timestamp.fromDate(new Date(y, m - 1, d, 12))
  }
  return Timestamp.fromDate(new Date(value))
}

/**
 * NETWORK-FIRST read of a query:
 * 1) ask the server; 2) if the network fails, use Firestore's local cache
 * and mark the result fromCache so the UI can say "Showing offline data".
 * Permission errors etc. are NOT hidden — they are thrown.
 */
export async function readDocs(query) {
  try {
    const snapshot = await getDocsFromServer(query)
    return { snapshot, fromCache: false }
  } catch (error) {
    if (!isNetworkError(error)) throw error
    const snapshot = await getDocsFromCache(query)
    if (snapshot.empty) throw new OfflineError()
    return { snapshot, fromCache: true }
  }
}

/** NETWORK-FIRST read of one document. Returns { snapshot, fromCache }. */
export async function readDoc(ref) {
  try {
    const snapshot = await getDocFromServer(ref)
    return { snapshot, fromCache: false }
  } catch (error) {
    if (!isNetworkError(error)) throw error
    try {
      const snapshot = await getDocFromCache(ref)
      return { snapshot, fromCache: true }
    } catch {
      throw new OfflineError()
    }
  }
}

/** Readable message for any error (Firestore codes -> words). */
export function getErrorMessage(error) {
  if (!error) return ''
  if (error.code === 'permission-denied') return 'You do not have permission to do this.'
  if (error.code === 'failed-precondition' && /index/i.test(error.message)) {
    // "requires an index" = the index doesn't exist yet (deploy firestore.indexes.json);
    // "currently building" = it was just deployed and Firestore is still filling it.
    return /building/i.test(error.message)
      ? 'A database index is still being built. Please try again in a few minutes.'
      : 'This query needs a database index that has not been deployed yet (npm run deploy:rules).'
  }
  if (error.code === 'unavailable') return 'Cannot reach the server. Check your connection.'
  return error.message || 'Something went wrong.'
}
