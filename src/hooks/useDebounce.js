import { useEffect, useState } from 'react'

/**
 * Returns `value`, but only after it stopped changing for `delay` ms.
 * Used for search: we query Firestore once the user pauses typing, not on every key.
 */
export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    // A new keystroke cancels the previous timer.
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}
