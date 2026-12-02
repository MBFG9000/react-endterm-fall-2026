import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useWorkspace } from '../hooks/useWorkspace'
import { useBookmarks } from '../hooks/useBookmarks'
import { useFetch } from '../hooks/useFetch'
import { getMyAssignedTasks } from '../services/tasksService'
import { getMyRecentWorklogs } from '../services/worklogsService'
import TaskCard from '../components/TaskCard/TaskCard'
import { SkeletonList } from '../components/Skeleton/Skeleton'
import ErrorMessage from '../components/ErrorMessage/ErrorMessage'
import OfflineNotice from '../components/OfflineNotice/OfflineNotice'
import { formatDate, formatHours } from '../utils/formatters'
import styles from './ProfilePages.module.css'

// /profile/activity: tasks assigned to me + my recent worklogs ("My work").
export default function ProfileActivityPage() {
  const { user } = useAuth()
  const { currentTeam, currentTeamId } = useWorkspace()
  const { isBookmarked, toggle } = useBookmarks()

  const assigned = useFetch(
    () => (currentTeamId ? getMyAssignedTasks(currentTeamId, user.uid) : Promise.resolve(null)),
    [currentTeamId, user.uid],
  )
  const worklogs = useFetch(() => getMyRecentWorklogs(user.uid), [user.uid])

  return (
    <div className={styles.stack}>
      <section aria-labelledby="assigned-title">
        <h2 id="assigned-title">
          Assigned to me {currentTeam && <span className={styles.muted}>in {currentTeam.name}</span>}
        </h2>
        <OfflineNotice show={assigned.data?.fromCache} />
        {assigned.error ? (
          <ErrorMessage error={assigned.error} onRetry={assigned.refetch} />
        ) : assigned.isLoading && !assigned.data ? (
          <SkeletonList count={3} />
        ) : !assigned.data?.items.length ? (
          <p className={styles.muted}>
            Nothing is assigned to you here. <Link to="/tasks?assignee=none">See unassigned tasks</Link>
          </p>
        ) : (
          <ul className={styles.cardList}>
            {assigned.data.items.map((task) => (
              <TaskCard key={task.id} task={task} isBookmarked={isBookmarked(task.id)} onToggleBookmark={toggle} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="worklogs-title">
        <h2 id="worklogs-title">My recent worklogs</h2>
        {worklogs.error ? (
          <ErrorMessage error={worklogs.error} onRetry={worklogs.refetch} />
        ) : worklogs.isLoading && !worklogs.data ? (
          <SkeletonList count={3} height={40} />
        ) : !worklogs.data?.items.length ? (
          <p className={styles.muted}>You haven't logged time yet. Open a task and use "Log time".</p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Task</th>
                <th scope="col">Hours</th>
                <th scope="col">Note</th>
              </tr>
            </thead>
            <tbody>
              {worklogs.data.items.map((log) => (
                <tr key={log.id}>
                  <td>{formatDate(log.date)}</td>
                  <td>
                    {log.taskId ? <Link to={`/tasks/${log.taskId}`}>{log.taskKey || 'Task'}</Link> : '—'}
                    {log.taskTitle && <span className={styles.muted}> {log.taskTitle}</span>}
                  </td>
                  <td>{formatHours(log.hours)}</td>
                  <td>{log.note || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}
