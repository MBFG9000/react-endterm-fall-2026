import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useBookmarks } from '../hooks/useBookmarks'
import { useTaskDetails } from '../hooks/useTaskDetails'
import { useToast } from '../hooks/useToast'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import Badge from '../components/Badge/Badge'
import Icon from '../components/Icon/Icon'
import { StatusBadge, PriorityBadge } from '../components/Badge/TaskBadges'
import Button from '../components/Button/Button'
import BookmarkButton from '../components/BookmarkButton/BookmarkButton'
import ProgressBar from '../components/ProgressBar/ProgressBar'
import ConfirmDialog from '../components/ConfirmDialog/ConfirmDialog'
import EmptyState from '../components/EmptyState/EmptyState'
import ErrorMessage from '../components/ErrorMessage/ErrorMessage'
import OfflineNotice from '../components/OfflineNotice/OfflineNotice'
import Skeleton from '../components/Skeleton/Skeleton'
import InlineField from '../components/InlineField/InlineField'
import TaskWorklogs from '../components/TaskSections/TaskWorklogs'
import TaskComments from '../components/TaskSections/TaskComments'
import TaskHistory from '../components/TaskSections/TaskHistory'
import { TASK_PRIORITIES, TASK_STATUSES, TASK_TYPES, labelOf } from '../utils/constants'
import { formatDate, formatDateTime, formatHours, isOverdue, toDateInputValue } from '../utils/formatters'
import { getMemberList } from '../services/teamsService'
import styles from './TaskDetailsPage.module.css'

// Lazy page (see router). Dynamic route: /tasks/:taskId
export default function TaskDetailsPage() {
  const { taskId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { user } = useAuth()
  const { isBookmarked, toggle } = useBookmarks()
  const details = useTaskDetails(taskId)
  const { task, taskQuery, team, sprint, sprints, canEdit, canDelete, updateField } = details
  const { isTeamLoading, isSprintsLoading } = details
  // Back to the exact list the user came from (filters + page), if they came from one.
  const location = useLocation()
  const backTo = location.state?.backTo || '/tasks'
  useDocumentTitle(task ? `${task.key} ${task.title}` : 'Task')
  const memberName = (uid) => (isTeamLoading ? '…' : details.memberName(uid))

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  if (taskQuery.error)
    return <ErrorMessage error={taskQuery.error} onRetry={taskQuery.refetch} title="Could not load the task" />
  if (taskQuery.isLoading && !taskQuery.data) {
    return (
      <div className={styles.skeleton}>
        <Skeleton height={20} width="30%" />
        <Skeleton height={40} width="70%" />
        <Skeleton height={160} />
      </div>
    )
  }
  // Invalid id (/tasks/does-not-exist) -> friendly "not found" state, not a crash.
  if (!task) {
    return (
      <EmptyState
        title="Task not found"
        message="This task doesn't exist or was deleted."
        action={<Link to="/tasks">Back to tasks</Link>}
      />
    )
  }

  async function handleDelete() {
    setIsDeleting(true)
    try {
      await details.deleteTask()
      toast.success(`${task.key} deleted`)
      navigate('/tasks', { replace: true })
    } catch (error) {
      toast.error(error)
      setIsDeleting(false)
      setConfirmOpen(false)
    }
  }

  const overdue = isOverdue(task)
  const memberOptions = getMemberList(team).map((m) => ({ value: m.uid, label: m.name }))
  // Completed sprints are closed — a task can only move to planned/active ones (or stay where it is).
  const sprintOptions = sprints
    .filter((s) => s.status !== 'completed' || s.id === task.sprintId)
    .map((s) => ({ value: s.id, label: s.name }))

  // Why the edit controls are missing, and how to get them (null for members).
  const readOnlyHint = canEdit
    ? null
    : (action) =>
        user ? (
          `Only members of this team can ${action}.`
        ) : (
          <>
            <Link to="/login" state={{ from: location }}>
              Log in
            </Link>{' '}
            or{' '}
            <Link to="/signup" state={{ from: location }}>
              sign up free
            </Link>{' '}
            to {action}.
          </>
        )

  return (
    <article>
      <OfflineNotice show={taskQuery.data?.fromCache} />
      <nav className={styles.breadcrumbs} aria-label="Breadcrumbs">
        <Link to={backTo}>← All tasks</Link>
      </nav>

      <header className={styles.header}>
        <div className={styles.titleBlock}>
          <span className={styles.key}>{task.key}</span>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>{task.title}</h1>
            <BookmarkButton isBookmarked={isBookmarked(task.id)} taskKey={task.key} onToggle={() => toggle(task)} />
          </div>
          <div className={styles.badges}>
            <Badge tone="outline" icon={<Icon name={task.type} size={12} />}>
              {labelOf(TASK_TYPES, task.type)}
            </Badge>
            {task.labels?.map((label) => (
              <Badge key={label} tone="outline">
                {label}
              </Badge>
            ))}
          </div>
        </div>
        <div className={styles.actions}>
          {canEdit && (
            <Link to={`/tasks/${task.id}/edit`} className={styles.editLink}>
              Edit task
            </Link>
          )}
          {canDelete && (
            <Button variant="danger" onClick={() => setConfirmOpen(true)}>
              Delete
            </Button>
          )}
        </div>
      </header>

      {readOnlyHint && (
        <p className={styles.guestNotice}>You are viewing this task read-only. {readOnlyHint('edit it')}</p>
      )}

      <div className={styles.layout}>
        <section className={styles.description} aria-labelledby="desc-title">
          <h2 id="desc-title">Description</h2>
          {task.description ? (
            <p className={styles.text}>{task.description}</p>
          ) : (
            <p className={styles.muted}>No description.</p>
          )}

          <h2>Time</h2>
          <p className={styles.muted}>
            Spent {formatHours(task.spentHours)} of {formatHours(task.estimateHours)} estimated
          </p>
          <ProgressBar value={task.spentHours} max={task.estimateHours || 1} label="Time spent vs estimate" />
        </section>

        <aside className={styles.sidebar} aria-labelledby="details-title">
          <header className={styles.sidebarHead}>
            <h2 id="details-title">Details</h2>
            {/* A second, smaller Edit right next to the fields it changes. */}
            {canEdit && (
              <Link to={`/tasks/${task.id}/edit`} className={styles.fieldsEdit} aria-label={`Edit ${task.key} details`}>
                <Icon name="pencil" size={14} />
                Edit
              </Link>
            )}
          </header>
          {/* Each editable row has its own small pencil: change one field without the full form. */}
          <dl className={styles.meta}>
            <InlineField
              id="status"
              label="Status"
              display={<StatusBadge status={task.status} />}
              canEdit={canEdit}
              options={TASK_STATUSES}
              initialValue={task.status}
              onSave={(value) => updateField('status', value)}
            />
            <InlineField
              id="priority"
              label="Priority"
              display={<PriorityBadge priority={task.priority} />}
              canEdit={canEdit}
              options={TASK_PRIORITIES}
              initialValue={task.priority}
              onSave={(value) => updateField('priority', value)}
            />
            <InlineField
              id="assignee"
              label="Assignee"
              display={task.assignee?.name || 'Unassigned'}
              canEdit={canEdit}
              options={memberOptions}
              placeholder="Unassigned"
              initialValue={task.assigneeId ?? ''}
              onSave={(value) => updateField('assigneeId', value)}
            />
            <InlineField
              id="reporter"
              label="Reporter"
              display={memberName(task.reporterId)}
              canEdit={canEdit}
              options={memberOptions}
              initialValue={task.reporterId ?? ''}
              onSave={(value) => updateField('reporterId', value)}
            />
            <MetaRow label="Author" value={memberName(task.authorId)} />
            <InlineField
              id="sprint"
              label="Sprint"
              display={
                sprint ? (
                  <Link to={`/sprints/${sprint.id}`}>{sprint.name}</Link>
                ) : task.sprintId ? (
                  isSprintsLoading ? (
                    '…'
                  ) : (
                    'Unknown sprint'
                  )
                ) : (
                  'Backlog'
                )
              }
              canEdit={canEdit}
              options={sprintOptions}
              placeholder="Backlog (no sprint)"
              initialValue={task.sprintId ?? ''}
              onSave={(value) => updateField('sprintId', value)}
            />
            <InlineField
              id="due"
              label="Due date"
              type="date"
              display={
                <span className={overdue ? styles.overdue : ''}>
                  {overdue && 'Overdue · '}
                  {formatDate(task.dueDate)}
                </span>
              }
              canEdit={canEdit}
              initialValue={toDateInputValue(task.dueDate)}
              onSave={(value) => updateField('dueDate', value)}
            />
            <InlineField
              id="estimate"
              label="Estimate"
              type="number"
              display={formatHours(task.estimateHours)}
              canEdit={canEdit}
              initialValue={String(task.estimateHours ?? 0)}
              onSave={(value) => updateField('estimateHours', value)}
            />
            <MetaRow label="Created" value={formatDateTime(task.createdAt)} />
            <MetaRow label="Updated" value={formatDateTime(task.updatedAt)} />
            {task.closedAt && <MetaRow label="Closed" value={formatDateTime(task.closedAt)} />}
          </dl>
        </aside>
      </div>

      <TaskWorklogs
        readOnlyHint={readOnlyHint}
        query={details.worklogsQuery}
        canEdit={canEdit}
        currentUid={user?.uid}
        onLog={details.logTime}
        onDelete={details.deleteWorklog}
      />
      <TaskComments
        readOnlyHint={readOnlyHint}
        query={details.commentsQuery}
        canEdit={canEdit}
        currentUid={user?.uid}
        onAdd={details.addComment}
        onEdit={details.editComment}
        onDelete={details.deleteComment}
      />
      <TaskHistory query={details.historyQuery} />

      <ConfirmDialog
        isOpen={confirmOpen}
        title={`Delete ${task.key}?`}
        message="The task will be removed for everyone in the team. This cannot be undone."
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </article>
  )
}

function MetaRow({ label, value }) {
  return (
    <div className={styles.metaRow}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
