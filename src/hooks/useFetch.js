import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'

/**
 * Loads data with any async `fetcher` (usually a service function).
 *
 *   const { data, error, isLoading, refetch } = useFetch(() => getTasks(teamId, params), [teamId, params])
 *
 * - Dedupe: the request runs only when `deps` really change (compared as JSON),
 *   so re-renders with the same params don't send new requests.
 * - Stale-response guard: every request gets an id; when an old, slow response
 *   arrives after a newer request started, it is ignored.
 * - Keeps the previous data while the next page loads (no flicker).
 * - Refetches automatically when the browser comes back online.
 */
export function useFetch(fetcher, deps) {
  const depsKey = JSON.stringify(deps)
  const [reloadCount, setReloadCount] = useState(0)
  const requestKey = `${depsKey}#${reloadCount}`

  // `key` tells which request this result belongs to.
  const [result, setResult] = useState({ key: null, data: null, error: null })
  const requestIdRef = useRef(0)

  // useEffectEvent: always calls the LATEST fetcher without making it an effect dependency.
  const runFetcher = useEffectEvent(() => fetcher())

  useEffect(() => {
    requestIdRef.current += 1
    const requestId = requestIdRef.current
    runFetcher().then(
      (data) => {
        if (requestId === requestIdRef.current) setResult({ key: requestKey, data, error: null })
      },
      (error) => {
        if (requestId === requestIdRef.current) setResult((prev) => ({ key: requestKey, data: prev.data, error }))
      },
    )
  }, [requestKey])

  const refetch = useCallback(() => setReloadCount((n) => n + 1), [])

  useEffect(() => {
    window.addEventListener('online', refetch)
    return () => window.removeEventListener('online', refetch)
  }, [refetch])

  return {
    data: result.data,
    error: result.key === requestKey ? result.error : null,
    isLoading: result.key !== requestKey,
    refetch,
  }
}
