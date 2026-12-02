import { useEffect, useRef } from 'react'
import { useOnlineStatus } from '../../hooks/useOnlineStatus'
import { useToast } from '../../hooks/useToast'
import styles from './OnlineIndicator.module.css'

/** Dot + text in the header. Shows a toast when the connection comes back. */
export default function OnlineIndicator() {
  const isOnline = useOnlineStatus()
  const toast = useToast()
  const wasOnline = useRef(isOnline)

  useEffect(() => {
    if (isOnline && !wasOnline.current) toast.success('Back online — refreshing data')
    if (!isOnline && wasOnline.current) toast.info('You are offline. Showing saved data.')
    wasOnline.current = isOnline
  }, [isOnline, toast])

  // Being online is the normal case — the pill only appears when the connection is gone.
  if (isOnline) return null
  return (
    <span className={`${styles.indicator} ${styles.offline}`} role="status">
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.label}>Offline</span>
    </span>
  )
}
