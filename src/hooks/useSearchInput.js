import { useEffect, useEffectEvent, useState } from 'react'
import { useDebounce } from './useDebounce'

/**
 * Text input that is synced with a URL param, with debounce:
 * - typing updates the input immediately, the URL (and the query) 400 ms later;
 * - when the URL changes from outside (back/forward, "Clear filters"), the input follows.
 */
export function useSearchInput(urlValue, onCommit, delay = 400) {
  const [input, setInput] = useState(urlValue)
  const debounced = useDebounce(input, delay)

  // "Adjust state during render" (React docs pattern): if the URL changed from outside,
  // copy it into the input. If it's the value we just committed, nothing changes.
  const [lastUrlValue, setLastUrlValue] = useState(urlValue)
  if (urlValue !== lastUrlValue) {
    setLastUrlValue(urlValue)
    if (urlValue !== debounced) setInput(urlValue)
  }

  const commit = useEffectEvent((value) => {
    if (value !== urlValue) onCommit(value)
  })

  // Runs only when the debounced text changes.
  useEffect(() => {
    commit(debounced)
  }, [debounced])

  return [input, setInput]
}
