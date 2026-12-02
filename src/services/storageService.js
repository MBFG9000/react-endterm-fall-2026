// The ONLY file in the app that touches localStorage.
// Components and slices call these functions instead, so storage details
// (key names, JSON, errors in private mode) live in one place.

const PREFIX = 'tt:' // "team tracker" — avoids clashes with other apps on localhost

export const STORAGE_KEYS = {
  currentTeamId: 'currentTeamId',
  guestBookmarks: 'guestBookmarks',
  guestPreferences: 'guestPreferences',
}

export function getItem(key, fallback = null) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    // Broken JSON or storage blocked (private mode) — just use the fallback.
    return fallback
  }
}

export function setItem(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Storage full or blocked — the app still works, it just won't remember.
  }
}

export function removeItem(key) {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    // ignore
  }
}
