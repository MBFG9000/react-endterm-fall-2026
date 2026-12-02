import Badge from './Badge'
import { TASK_PRIORITIES, TASK_STATUSES, labelOf } from '../../utils/constants'
import styles from './TaskBadges.module.css'

// Each status/priority has its own color AND its own shape, so it reads without color too.
const STATUS_TONES = { todo: 'neutral', in_progress: 'info', review: 'violet', done: 'success' }
const PRIORITY_TONES = { low: 'neutral', medium: 'info', high: 'warning', critical: 'danger' }
const PRIORITY_LEVELS = { low: 1, medium: 2, high: 3, critical: 4 }

export function StatusBadge({ status }) {
  return (
    <Badge tone={STATUS_TONES[status]} icon={<span className={`${styles.status} ${styles[status]}`} />}>
      {labelOf(TASK_STATUSES, status)}
    </Badge>
  )
}

export function PriorityBadge({ priority }) {
  const level = PRIORITY_LEVELS[priority] ?? 0
  return (
    <Badge
      tone={PRIORITY_TONES[priority]}
      title="Priority"
      icon={
        <span className={styles.bars}>
          {[1, 2, 3, 4].map((n) => (
            <span key={n} className={n <= level ? styles.on : ''} />
          ))}
        </span>
      }
    >
      {labelOf(TASK_PRIORITIES, priority)}
    </Badge>
  )
}
