// Pure search helpers — shared by the app (tasksService) and the seed script (Node),
// so search tokens are always built the same way.

const WORD_SPLIT = /[^\p{L}\p{N}-]+/u
const MAX_TOKEN_LENGTH = 20

/**
 * Firestore has no full-text search. We store every word prefix of the title
 * and key ("login" -> l, lo, log, logi, login) and query with array-contains.
 */
export function buildSearchTokens(title, key = '') {
  const words = `${title} ${key} ${key.replace('-', ' ')}`.toLowerCase().split(WORD_SPLIT).filter(Boolean)
  const tokens = new Set()
  for (const word of words) {
    for (let i = 1; i <= Math.min(word.length, MAX_TOKEN_LENGTH); i++) tokens.add(word.slice(0, i))
  }
  return [...tokens]
}

/** Search uses the first word typed (one array-contains per query is a Firestore limit). */
export function normalizeSearchTerm(q = '') {
  const first = q.toLowerCase().trim().split(WORD_SPLIT).filter(Boolean)[0] || ''
  return first.slice(0, MAX_TOKEN_LENGTH)
}
