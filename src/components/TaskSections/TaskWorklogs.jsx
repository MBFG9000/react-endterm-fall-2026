import Avatar from '../Avatar/Avatar'
import Button from '../Button/Button'
import LogTimeForm from '../LogTimeForm/LogTimeForm'
import { SkeletonList } from '../Skeleton/Skeleton'
import ErrorMessage from '../ErrorMessage/ErrorMessage'
import { formatDate, formatHours } from '../../utils/formatters'
import styles from './TaskSections.module.css'

export default function TaskWorklogs({ query, canEdit, currentUid, onLog, onDelete, readOnlyHint }) {
  const items = query.data?.items ?? []
  return (
    <section className={styles.section} aria-labelledby="worklogs-title">
      <h2 id="worklogs-title">Worklogs</h2>
      {canEdit ? (
        <div className={styles.formBox}>
          <LogTimeForm onSubmit={onLog} />
        </div>
      ) : (
        readOnlyHint && <p className={styles.hint}>{readOnlyHint('log time')}</p>
      )}
      {query.error ? (
        <ErrorMessage error={query.error} onRetry={query.refetch} />
      ) : query.isLoading && !query.data ? (
        <SkeletonList count={2} height={44} />
      ) : items.length === 0 ? (
        <p className={styles.muted}>No time logged yet.</p>
      ) : (
        <ul className={styles.list}>
          {items.map((log) => (
            <li key={log.id} className={styles.row}>
              <Avatar name={log.userName} size={28} />
              <div className={styles.rowBody}>
                <strong>{log.userName}</strong> logged <strong>{formatHours(log.hours)}</strong> on{' '}
                {formatDate(log.date)}
                {log.note && <p className={styles.note}>{log.note}</p>}
              </div>
              {log.userId === currentUid && (
                <Button
                  variant="ghost"
                  onClick={() => onDelete(log)}
                  aria-label={`Delete worklog of ${formatHours(log.hours)}`}
                >
                  Delete
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
