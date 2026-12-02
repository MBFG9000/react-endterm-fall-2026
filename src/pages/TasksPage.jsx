import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useWorkspace } from '../hooks/useWorkspace'
import { useBookmarks } from '../hooks/useBookmarks'
import { useFetch } from '../hooks/useFetch'
import { useTaskQueryParams } from '../hooks/useTaskQueryParams'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { getTasks } from '../services/tasksService'
import { ASSIGNEE_ME } from '../utils/constants'
import { getSprints } from '../services/sprintsService'
import PageHeader from '../components/PageHeader/PageHeader'
import TaskFilters from '../components/TaskFilters/TaskFilters'
import TaskCard from '../components/TaskCard/TaskCard'
import Pagination from '../components/Pagination/Pagination'
import { SkeletonList } from '../components/Skeleton/Skeleton'
import ErrorMessage from '../components/ErrorMessage/ErrorMessage'
import EmptyState from '../components/EmptyState/EmptyState'
import OfflineNotice from '../components/OfflineNotice/OfflineNotice'
import Button from '../components/Button/Button'
import Icon from '../components/Icon/Icon'
import styles from './TasksPage.module.css'

export default function TasksPage() {
  const { user } = useAuth()
  const { currentTeam, currentTeamId, members, canEdit, isLoading: teamsLoading, error: teamsError } = useWorkspace()
  const { isBookmarked, toggle, list: bookmarks } = useBookmarks()
  const { params, setParams, clearFilters, hasFilters } = useTaskQueryParams()
  useDocumentTitle('Tasks')

  // All searching/filtering/sorting/paging happens in Firestore (tasksService.getTasks).
  // Starts as soon as a team id is known (remembered or the demo team) — it doesn't wait for the
  // team list. The user id matters only for "Assigned to me", so login doesn't refetch otherwise.
  const uidForQuery = params.assignee === ASSIGNEE_ME ? user?.uid : undefined
  const tasks = useFetch(
    () => (currentTeamId ? getTasks(currentTeamId, params, uidForQuery) : Promise.resolve(null)),
    [currentTeamId, params, uidForQuery],
  )
  const sprints = useFetch(() => (currentTeamId ? getSprints(currentTeamId) : Promise.resolve(null)), [currentTeamId])

  // Same skeleton as the list itself, so the page doesn't jump when the workspace arrives.
  // If the tasks came back first, show them right away; the team name fills in a moment later.
  if (teamsLoading && !currentTeam && !tasks.data) return <SkeletonList count={6} />
  if (teamsError && !currentTeam) return <ErrorMessage error={{ message: teamsError }} />
  if (!currentTeam && !teamsLoading) {
    return (
      <EmptyState
        title="No team yet"
        message="Create a team or join one with an invite code in your settings."
        action={<Link to="/profile/settings">Open settings</Link>}
      />
    )
  }

  const data = tasks.data
  const teamName = currentTeam?.name ?? '…'
  const totalPages = data?.total != null ? Math.max(1, Math.ceil(data.total / params.pageSize)) : null

  return (
    <>
      <PageHeader
        eyebrow="Backlog"
        title="Tasks"
        subtitle={
          <>
            {data?.total != null
              ? `${data.total} ${data.total === 1 ? 'task matches' : 'tasks match'} the current view in ${teamName}`
              : teamName}
            {!canEdit && ' · read-only'}
          </>
        }
        actions={
          <>
            {/* Starred tasks are one click away (guests have no profile page). */}
            {bookmarks.length > 0 && (
              <Link to={user ? '/profile/bookmarks' : '/bookmarks'} className={styles.starredLink}>
                <Icon name="star" size={15} filled /> Bookmarks ({bookmarks.length})
              </Link>
            )}
            {canEdit && (
              <Link to="/tasks/new" className={styles.newButton}>
                + New task
              </Link>
            )}
          </>
        }
      />

      <section className={styles.panel} aria-label="Tasks">
        <TaskFilters
          params={params}
          setParams={setParams}
          clearFilters={clearFilters}
          hasFilters={hasFilters}
          members={members}
          sprints={sprints.data?.items ?? []}
          isSignedIn={Boolean(user)}
        />

        <OfflineNotice show={data?.fromCache} />

        {tasks.error ? (
          <ErrorMessage error={tasks.error} onRetry={tasks.refetch} title="Could not load tasks" />
        ) : tasks.isLoading && !data ? (
          <SkeletonList count={Math.min(params.pageSize, 6)} />
        ) : data?.outOfRange ? (
          <EmptyState
            title="This page doesn't exist"
            message={`There are only ${totalPages ?? 'a few'} pages for these filters.`}
            action={
              <>
                {totalPages > 1 && (
                  <Button onClick={() => setParams({ page: totalPages })}>Go to last page ({totalPages})</Button>
                )}
                <Button variant="secondary" onClick={() => setParams({ page: 1 })}>
                  Go to page 1
                </Button>
              </>
            }
          />
        ) : data?.items.length === 0 ? (
          <EmptyState
            icon="search"
            title={params.q ? `No tasks match “${params.q}”` : 'No tasks match your filters'}
            message={hasFilters ? 'Try another word, or use “Clear filters” above.' : 'This team has no tasks yet.'}
          />
        ) : (
          // aria-busy + lower opacity while the next page loads (old page stays visible).
          <ul className={`${styles.list} ${tasks.isLoading ? styles.loading : ''}`} aria-busy={tasks.isLoading}>
            {data?.items.map((task) => (
              <TaskCard key={task.id} task={task} isBookmarked={isBookmarked(task.id)} onToggleBookmark={toggle} />
            ))}
          </ul>
        )}

        {data && !data.outOfRange && data.items.length > 0 && (
          <Pagination
            page={params.page}
            totalPages={totalPages}
            pageSize={params.pageSize}
            hasMore={data.items.length === params.pageSize}
            onPageChange={(page) => {
              setParams({ page })
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            onPageSizeChange={(pageSize) => setParams({ pageSize })}
          />
        )}
      </section>
    </>
  )
}
