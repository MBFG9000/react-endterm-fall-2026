import { memo } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Avatar from '../Avatar/Avatar'
import Icon from '../Icon/Icon'
import BookmarkButton from '../BookmarkButton/BookmarkButton'
import { StatusBadge, PriorityBadge } from '../Badge/TaskBadges'
import { TASK_TYPES, labelOf } from '../../utils/constants'
import { formatDate, formatHours, isOverdue } from '../../utils/formatters'
import styles from './TaskCard.module.css'

/**
 * One task card in the grid. React.memo: when the list re-renders (e.g. a star changes),
 * only cards whose props changed re-render — that's why onToggleBookmark is a useCallback.
 *
 * The title link is "stretched" over the whole card with CSS, so the card is clickable,
 * while the star stays a separate button (no button inside a link).
 */
function TaskCard({ task, isBookmarked, onToggleBookmark }) {
  const overdue = isOverdue(task)
  // The details page's "← All tasks" returns to this exact list (filters + page).
  const { pathname, search } = useLocation()
  const assignee = task.assignee?.name || 'Unassigned'
  return (
    <li className={`${styles.card} ${overdue ? styles.overdue : ''}`}>
      <span className={styles.avatar} title={assignee}>
        <Avatar name={task.assignee?.name || '–'} avatarUrl={task.assignee?.avatarUrl} size={40} />
        <span className="visually-hidden">Assignee: {assignee}</span>
      </span>

      <div className={styles.main}>
        <div className={styles.top}>
          <h3 className={styles.title}>
            <Link to={`/tasks/${task.id}`} state={{ backTo: pathname + search }} className={styles.link}>
              {task.title}
            </Link>
          </h3>
          <StatusBadge status={task.status} />
        </div>

        <p className={styles.meta}>
          {!task.assignee?.name && <span className={styles.unassigned}>Unassigned ·</span>}
          <span className={styles.type}>
            <Icon name={task.type} size={14} />
            {labelOf(TASK_TYPES, task.type)}
          </span>
          <span aria-hidden="true">·</span>
          <span className={overdue ? styles.overdueText : ''}>
            {overdue ? 'Overdue · ' : 'Due '}
            {formatDate(task.dueDate)}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {formatHours(task.spentHours)} of {formatHours(task.estimateHours)} logged
          </span>
        </p>

        <div className={styles.footer}>
          <PriorityBadge priority={task.priority} />
          {task.labels?.map((label) => (
            <span key={label} className={styles.label}>
              {label}
            </span>
          ))}
          {/* Key + star stay together on one line. */}
          <span className={styles.end}>
            <span className={styles.key}>{task.key}</span>
            <span className={styles.star}>
              <BookmarkButton isBookmarked={isBookmarked} taskKey={task.key} onToggle={() => onToggleBookmark(task)} />
            </span>
          </span>
        </div>
      </div>
    </li>
  )
}

export default memo(TaskCard)
