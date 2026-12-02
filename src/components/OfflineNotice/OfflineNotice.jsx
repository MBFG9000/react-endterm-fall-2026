import styles from './OfflineNotice.module.css'

/** Shown above data that came from Firestore's offline cache (fromCache: true). */
export default function OfflineNotice({ show }) {
  if (!show) return null
  return (
    <p className={styles.notice} role="status">
      Showing offline data — it may be out of date.
    </p>
  )
}
