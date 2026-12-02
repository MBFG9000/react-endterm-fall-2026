import { useSyncExternalStore } from 'react'

// The browser tells us about connectivity with 'online'/'offline' events.
// useSyncExternalStore is React's built-in way to subscribe to such outside values.
function subscribe(callback) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

export function useOnlineStatus() {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true, // server render fallback (not used, but required)
  )
}
