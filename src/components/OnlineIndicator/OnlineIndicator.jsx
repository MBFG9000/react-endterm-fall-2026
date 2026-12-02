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

  // Always visible: a quiet green "Online" pill, a red "Offline" one when the connection drops.
  return (
    <span
      className={`${styles.indicator} ${isOnline ? styles.online : styles.offline}`}
      role="status"
      title={isOnline ? 'Online — changes are saved right away' : 'Offline — showing saved data'}
    >
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.label}>{isOnline ? 'Online' : 'Offline'}</span>
    </span>
  )
}
