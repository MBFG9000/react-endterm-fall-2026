import { SkeletonList } from '../Skeleton/Skeleton'
import ErrorMessage from '../ErrorMessage/ErrorMessage'
import { formatDateTime } from '../../utils/formatters'
import styles from './TaskSections.module.css'

/** Append-only change log (who changed what, from → to). */
export default function TaskHistory({ query }) {
  const items = query.data?.items ?? []
  return (
    <section className={styles.section} aria-labelledby="history-title">
      <h2 id="history-title">History</h2>
      {query.error ? (
        <ErrorMessage error={query.error} onRetry={query.refetch} />
      ) : query.isLoading && !query.data ? (
        <SkeletonList count={3} height={28} />
      ) : items.length === 0 ? (
        <p className={styles.muted}>No changes yet.</p>
      ) : (
        <ol className={styles.timeline}>
          {items.map((entry) => (
            <li key={entry.id}>
              <span className={styles.muted}>{formatDateTime(entry.createdAt)}</span>
              <span>
                <strong>{entry.userName}</strong> changed <strong>{entry.field}</strong>: {entry.from} → {entry.to}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
