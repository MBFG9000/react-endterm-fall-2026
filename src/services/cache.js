// Small in-memory cache for service reads (lives until the page reloads).
// - get/set with a TTL (time to live), so data is reused for ~60 s instead of re-requested
// - cached(): also shares one promise between identical requests that run at the same time
// - invalidate(prefix): mutations call this so the next read gets fresh data

const DEFAULT_TTL_MS = 60 * 1000

const store = new Map() // key -> { value, expiresAt }
const inFlight = new Map() // key -> Promise
let generation = 0 // bumps on every invalidate, so late responses can't refill a cleared cache

export function get(key) {
  const entry = store.get(key)
  if (!entry) return undefined
  if (Date.now() > entry.expiresAt) {
    store.delete(key)
    return undefined
  }
  return entry.value
}

export function set(key, value, ttlMs = DEFAULT_TTL_MS) {
  store.set(key, { value, expiresAt: Date.now() + ttlMs })
}

export function invalidate(prefix) {
  generation += 1
  for (const key of [...store.keys()]) {
    if (key.startsWith(prefix)) store.delete(key)
  }
  for (const key of [...inFlight.keys()]) {
    if (key.startsWith(prefix)) inFlight.delete(key)
  }
}

export function clear() {
  generation += 1
  store.clear()
  inFlight.clear()
}

/**
 * Returns cached value for `key`, or runs `fetcher` once and caches its result.
 * Results read from Firestore's offline cache (`fromCache: true`) are NOT cached here,
 * so we try the server again as soon as the user is back online.
 */
export function cached(key, fetcher, ttlMs = DEFAULT_TTL_MS) {
  const hit = get(key)
  if (hit !== undefined) return Promise.resolve(hit)
  if (inFlight.has(key)) return inFlight.get(key)

  const startedAt = generation
  const promise = fetcher()
    .then((result) => {
      if (startedAt === generation && !result?.fromCache) set(key, result, ttlMs)
      return result
    })
    .finally(() => {
      if (inFlight.get(key) === promise) inFlight.delete(key)
    })
  inFlight.set(key, promise)
  return promise
}
