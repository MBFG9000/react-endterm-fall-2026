import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useSprintPlanning } from '../hooks/useSprintPlanning'
import PageHeader from '../components/PageHeader/PageHeader'
import Button from '../components/Button/Button'
import Card from '../components/Card/Card'
import Modal from '../components/Modal/Modal'
import ConfirmDialog from '../components/ConfirmDialog/ConfirmDialog'
import ProgressBar from '../components/ProgressBar/ProgressBar'
import LogTimeForm from '../components/LogTimeForm/LogTimeForm'
import KanbanBoard from '../components/Kanban/KanbanBoard'
import EmptyState from '../components/EmptyState/EmptyState'
import ErrorMessage from '../components/ErrorMessage/ErrorMessage'
import Spinner from '../components/Spinner/Spinner'
import { TASK_PRIORITIES, labelOf } from '../utils/constants'
import { formatDateTime, formatHours } from '../utils/formatters'
import styles from './SprintDetailsPage.module.css'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

// Custom business feature. Lazy, protected, dynamic route: /sprints/:sprintId
export default function SprintDetailsPage() {
  const { sprintId } = useParams()
  // key: switching to another sprint starts with clean state.
  return <SprintView key={sprintId} sprintId={sprintId} />
}

function SprintView({ sprintId }) {
  const planning = useSprintPlanning(sprintId)
  useDocumentTitle(planning.sprint?.name || 'Sprint')
  const { sprint, error, isLoading, capacity, canEdit, busy } = planning
  const [confirm, setConfirm] = useState(null) // 'start' | 'complete' | null
  const [logTask, setLogTask] = useState(null)

  if (error)
    return <ErrorMessage error={error} title="Could not load the sprint" onRetry={() => window.location.reload()} />
  if (isLoading) return <Spinner label="Loading sprint…" />
  if (!sprint) {
    return (
      <EmptyState
        title="Sprint not found"
        message="It may have been deleted."
        action={<Link to="/sprints">Back to sprints</Link>}
      />
    )
  }

  async function runConfirmed() {
    if (confirm === 'start') await planning.start()
    if (confirm === 'complete') await planning.complete()
    setConfirm(null)
  }

  return (
    <>
      {/* Active sprint: header and board share one wide area, so their edges line up. */}
      <div className={sprint.status === 'active' ? styles.wide : undefined}>
        {/* Kept minimal on purpose: just the sprint name and its main action. */}
        <PageHeader
          title={sprint.name}
          actions={
            canEdit && (
              <>
                {sprint.status === 'planned' && (
                  <Button
                    onClick={() => setConfirm('start')}
                    isLoading={busy === 'start'}
                    disabled={planning.tasks.length === 0}
                  >
                    Start sprint
                  </Button>
                )}
                {sprint.status === 'active' && (
                  <Button onClick={() => setConfirm('complete')} isLoading={busy === 'complete'}>
                    Complete sprint
                  </Button>
                )}
              </>
            )
          }
        />

        {/* While planning, capacity is one quiet line of text (no card, no bar). */}
        {sprint.status === 'planned' && (
          <p className={styles.capacity}>
            Capacity: {formatHours(capacity.plannedHours)} planned of {formatHours(capacity.capacityHours)}
            {capacity.isOver && <> · over by {formatHours(capacity.plannedHours - capacity.capacityHours)}</>}
          </p>
        )}

        {sprint.status === 'planned' && <PlanningPanels planning={planning} />}

        {sprint.status === 'active' && (
          <>
            {!canEdit && <p className={styles.muted}>You are viewing this board read-only.</p>}
            <KanbanBoard
              columns={planning.columns}
              canEdit={canEdit}
              onMove={planning.moveTask}
              onLogTime={setLogTask}
            />
          </>
        )}
      </div>

      {sprint.status === 'completed' && <SprintReport sprint={sprint} tasks={planning.tasks} />}

      <ConfirmDialog
        isOpen={confirm !== null}
        title={confirm === 'start' ? 'Start this sprint?' : 'Complete this sprint?'}
        message={
          confirm === 'start'
            ? 'The sprint becomes active and the Kanban board opens. Only one sprint can be active at a time.'
            : `The report will be saved: ${planning.reportPreview.completedTasks} of ${planning.reportPreview.totalTasks} tasks done (${planning.reportPreview.completionRate}%). Unfinished tasks go back to the backlog.`
        }
        confirmLabel={confirm === 'start' ? 'Start' : 'Complete'}
        isLoading={busy === 'start' || busy === 'complete'}
        onConfirm={runConfirmed}
        onCancel={() => setConfirm(null)}
      />

      <Modal isOpen={logTask !== null} title={`Log time · ${logTask?.key ?? ''}`} onClose={() => setLogTask(null)}>
        <LogTimeForm
          onCancel={() => setLogTask(null)}
          onSubmit={async (values) => {
            await planning.logTime(logTask, values)
            setLogTask(null)
          }}
        />
      </Modal>
    </>
  )
}

function PlanningPanels({ planning }) {
  const { backlog, tasks, canEdit, busy, addTask, removeTask } = planning
  return (
    <div className={styles.panels}>
      <TaskPanel
        title="Backlog"
        subtitle="Tasks without a sprint, most important first"
        tasks={backlog}
        empty="The backlog is empty."
        renderAction={(task) =>
          canEdit && (
            <Button
              variant="secondary"
              onClick={() => addTask(task)}
              isLoading={busy === task.id}
              aria-label={`Add ${task.key} to sprint`}
            >
              Add →
            </Button>
          )
        }
      />
      <TaskPanel
        title="In this sprint"
        subtitle={`${tasks.length} task${tasks.length === 1 ? '' : 's'}`}
        tasks={tasks}
        empty="Add tasks from the backlog."
        renderAction={(task) =>
          canEdit && (
            <Button
              variant="ghost"
              onClick={() => removeTask(task)}
              isLoading={busy === task.id}
              aria-label={`Remove ${task.key} from sprint`}
            >
              ← Remove
            </Button>
          )
        }
      />
    </div>
  )
}

function TaskPanel({ title, subtitle, tasks, empty, renderAction }) {
  return (
    <section className={styles.panel} aria-label={title}>
      <header className={styles.panelHead}>
        <h2>{title}</h2>
        <span className={styles.muted}>{subtitle}</span>
      </header>
      {tasks.length === 0 ? (
        <p className={styles.muted}>{empty}</p>
      ) : (
        <ul className={styles.taskList}>
          {tasks.map((task) => (
            <li key={task.id} className={styles.taskRow}>
              <div className={styles.taskInfo}>
                <Link to={`/tasks/${task.id}`} className={styles.taskKey}>
                  {task.key}
                </Link>
                <span className={styles.taskTitle}>{task.title}</span>
                <span className={styles.muted}>
                  {labelOf(TASK_PRIORITIES, task.priority)} · {formatHours(task.estimateHours)} ·{' '}
                  {task.assignee?.name || 'Unassigned'}
                </span>
              </div>
              {renderAction(task)}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function SprintReport({ sprint, tasks }) {
  const report = sprint.report
  if (!report) return <EmptyState title="No report" message="This sprint was completed without a report." />
  const stats = [
    { label: 'Completed tasks', value: `${report.completedTasks} / ${report.totalTasks}` },
    { label: 'Completion', value: `${report.completionRate}%` },
    { label: 'Planned hours', value: formatHours(report.plannedHours) },
    { label: 'Spent hours', value: formatHours(report.spentHours) },
  ]
  return (
    <section aria-labelledby="report-title">
      <h2 id="report-title">Sprint report</h2>
      <p className={styles.muted}>Completed {formatDateTime(report.completedAt)}</p>
      <div className={styles.reportGrid}>
        {stats.map((stat) => (
          <Card key={stat.label} className={styles.stat}>
            <span className={styles.statValue}>{stat.value}</span>
            <span className={styles.muted}>{stat.label}</span>
          </Card>
        ))}
      </div>
      <ProgressBar value={report.completedTasks} max={report.totalTasks || 1} label="Completed tasks" />
      <h3 className={styles.doneTitle}>Done in this sprint</h3>
      {tasks.length === 0 ? (
        <p className={styles.muted}>No tasks were finished.</p>
      ) : (
        <ul className={styles.taskList}>
          {tasks.map((task) => (
            <li key={task.id} className={styles.taskRow}>
              <div className={styles.taskInfo}>
                <Link to={`/tasks/${task.id}`} className={styles.taskKey}>
                  {task.key}
                </Link>
                <span className={styles.taskTitle}>{task.title}</span>
              </div>
              <span className={styles.muted}>{formatHours(task.spentHours)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
