import styles from './Badge.module.css'

/**
 * Small pill label.
 * tone: 'neutral' (default) | 'info' | 'success' | 'warning' | 'violet' | 'danger' | 'outline'
 * icon: optional mark in front (status/priority icons — meaning never depends on color alone).
 */
export default function Badge({ tone = 'neutral', icon, children, title }) {
  return (
    <span className={`${styles.badge} ${styles[tone] ?? styles.neutral}`} title={title}>
      {icon && (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </span>
  )
}
