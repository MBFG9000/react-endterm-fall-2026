import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useWorkspace } from '../hooks/useWorkspace'
import { useFetch } from '../hooks/useFetch'
import { getDashboardStats } from '../services/statsService'
import { getSprints } from '../services/sprintsService'
import PageHeader from '../components/PageHeader/PageHeader'
import Select from '../components/Select/Select'
import BarList from '../components/BarList/BarList'
import ProgressBar from '../components/ProgressBar/ProgressBar'
import ErrorMessage from '../components/ErrorMessage/ErrorMessage'
import EmptyState from '../components/EmptyState/EmptyState'
import Skeleton from '../components/Skeleton/Skeleton'
import Spinner from '../components/Spinner/Spinner'
import { ASSIGNEE_NONE } from '../utils/constants'
import { formatHours } from '../utils/formatters'
import styles from './DashboardPage.module.css'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

// Builds /tasks?status=review&sprint=... links so clicks open the matching list.
function tasksLink(filters) {
  const url = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) if (value) url.set(key, value)
  const query = url.toString()
  return query ? `/tasks?${query}` : '/tasks'
}

// Lazy + protected route: /dashboard. All numbers come from Firestore aggregations.
export default function DashboardPage() {
  useDocumentTitle('Dashboard')
  const { currentTeam, currentTeamId, members, isLoading: teamsLoading } = useWorkspace()
  const [sprintId, setSprintId] = useState('') // '' = whole team

  const sprints = useFetch(() => (currentTeamId ? getSprints(currentTeamId) : Promise.resolve(null)), [currentTeamId])
  const memberRefs = members.map((m) => ({ uid: m.uid, name: m.name }))
  const stats = useFetch(
    () => (currentTeamId ? getDashboardStats(currentTeamId, sprintId || null, memberRefs) : Promise.resolve(null)),
    [currentTeamId, sprintId, memberRefs],
  )

  if (teamsLoading && !currentTeam) return <Spinner label="Loading workspace…" />
  if (!currentTeam) {
    return <EmptyState title="No team yet" message="Create or join a team in settings." action={<Link to="/profile/settings">Open settings</Link>} />
  }

  const data = stats.data
  const sprintOptions = (sprints.data?.items ?? []).map((s) => ({ value: s.id, label: `${s.name} (${s.status})` }))
  const sprint = sprintId || undefined

  const tiles = data && [
    { label: 'Total tasks', value: data.total, to: tasksLink({ sprint }) },
    { label: 'Open tasks', value: data.open, to: tasksLink({ sprint, status: 'todo' }), hint: 'not done yet' },
    { label: 'Overdue', value: data.overdue, to: tasksLink({ sprint, sort: 'dueDate', order: 'asc' }), hint: 'past due & not done' },
    { label: 'Completion', value: `${data.completionRate}%`, to: tasksLink({ sprint, status: 'done' }), hint: `${data.done} done` },
    { label: 'Hours logged', value: formatHours(data.hoursLogged), to: tasksLink({ sprint, sort: 'estimateHours' }), hint: `of ${formatHours(data.hoursEstimated)} estimated` },
  ]

  return (
    <>
      <PageHeader eyebrow="Overview" title="Dashboard" subtitle={`Live numbers for ${currentTeam.name}, counted by Firestore.`} />

      {/* Filters live in one row above the charts. */}
      <div className={styles.filters}>
        <label htmlFor="dash-sprint" className={styles.filterLabel}>
          Sprint
        </label>
        <Select
          id="dash-sprint"
          className={styles.sprintSelect}
          placeholder="All tasks (whole team)"
          options={sprintOptions}
          value={sprintId}
          onChange={(e) => setSprintId(e.target.value)}
        />
      </div>

      {stats.error ? (
        <ErrorMessage error={stats.error} onRetry={stats.refetch} title="Could not load statistics" />
      ) : !data ? (
        <div className={styles.tiles}>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} height={110} />
          ))}
        </div>
      ) : (
        <div className={stats.isLoading ? styles.loading : ''} aria-busy={stats.isLoading}>
          <ul className={styles.tiles}>
            {tiles.map((tile) => (
              <li key={tile.label}>
                <Link to={tile.to} className={styles.tile}>
                  <span className={styles.tileLabel}>{tile.label}</span>
                  <span className={styles.tileValue}>{tile.value}</span>
                  {tile.hint && <span className={styles.tileHint}>{tile.hint}</span>}
                </Link>
              </li>
            ))}
            {data.activeSprintProgress && (
              <li>
                <Link to={`/sprints/${data.activeSprintProgress.sprintId}`} className={styles.tile}>
                  <span className={styles.tileLabel}>Active sprint</span>
                  <span className={styles.tileValueSmall}>{data.activeSprintProgress.name}</span>
                  <ProgressBar
                    value={data.activeSprintProgress.done}
                    max={data.activeSprintProgress.total || 1}
                    label="Active sprint progress"
                  />
                  <span className={styles.tileHint}>
                    {data.activeSprintProgress.done} of {data.activeSprintProgress.total} tasks done
                  </span>
                </Link>
              </li>
            )}
          </ul>

          <div className={styles.charts}>
            <BarList
              title="Tasks by status"
              rows={data.byStatus.map((s) => ({ key: s.value, label: s.label, value: s.count, to: tasksLink({ sprint, status: s.value }) }))}
            />
            <BarList
              title="Tasks by priority"
              rows={[...data.byPriority].reverse().map((p) => ({
                key: p.value,
                label: p.label,
                value: p.count,
                to: tasksLink({ sprint, priority: p.value }),
              }))}
            />
            <BarList
              title="Workload by assignee (open tasks)"
              rows={data.workload.map((w) => ({
                key: w.uid,
                label: w.name,
                value: w.openTasks,
                detail: `${formatHours(w.hours)} est.`,
                to: tasksLink({ sprint, assignee: w.uid === 'none' ? ASSIGNEE_NONE : w.uid }),
              }))}
            />
          </div>
        </div>
      )}
    </>
  )
}
