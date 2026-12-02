import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useWorkspace } from '../hooks/useWorkspace'
import { useBookmarks } from '../hooks/useBookmarks'
import { useFetch } from '../hooks/useFetch'
import { getMyTaskStats } from '../services/statsService'
import { getMyHoursThisWeek } from '../services/worklogsService'
import Card from '../components/Card/Card'
import Avatar from '../components/Avatar/Avatar'
import Badge from '../components/Badge/Badge'
import Skeleton from '../components/Skeleton/Skeleton'
import { formatDate, formatHours } from '../utils/formatters'
import styles from './ProfilePages.module.css'

// /profile (index route): account info + personal activity stats.
export default function ProfileOverviewPage() {
  const { user } = useAuth()
  const { teams, currentTeam, currentTeamId } = useWorkspace()
  const { count: bookmarksCount } = useBookmarks()

  const taskStats = useFetch(
    () => (currentTeamId ? getMyTaskStats(currentTeamId, user.uid) : Promise.resolve(null)),
    [currentTeamId, user.uid],
  )
  const hoursWeek = useFetch(() => getMyHoursThisWeek(user.uid), [user.uid])

  const stats = [
    { label: 'Assigned to me · open', value: taskStats.data?.open, to: '/tasks?assignee=me&status=todo', loading: !taskStats.data && !taskStats.error },
    { label: 'Assigned to me · done', value: taskStats.data?.done, to: '/tasks?assignee=me&status=done', loading: !taskStats.data && !taskStats.error },
    { label: 'Hours logged this week', value: hoursWeek.data != null ? formatHours(hoursWeek.data) : '—', to: '/profile/activity', loading: hoursWeek.isLoading && hoursWeek.data == null },
    { label: 'Bookmarks', value: bookmarksCount, to: '/profile/bookmarks' },
  ]

  return (
    <div className={styles.stack}>
      <Card className={styles.account}>
        <Avatar name={user.displayName || user.email} size={64} />
        <div>
          <h2 className={styles.name}>{user.displayName || 'No name'}</h2>
          <p className={styles.muted}>{user.email}</p>
          <p className={styles.muted}>Member since {formatDate(user.createdAt)}</p>
        </div>
      </Card>

      <section aria-labelledby="stats-title">
        <h2 id="stats-title">My activity {currentTeam && <span className={styles.muted}>in {currentTeam.name}</span>}</h2>
        <ul className={styles.statGrid}>
          {stats.map((stat) => (
            <li key={stat.label}>
              <Link to={stat.to} className={styles.stat}>
                <span className={styles.statValue}>{stat.loading ? <Skeleton height={30} width={50} /> : (stat.value ?? '—')}</span>
                <span className={styles.muted}>{stat.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="teams-title">
        <h2 id="teams-title">My teams</h2>
        <ul className={styles.teamList}>
          {teams.map((team) => (
            <li key={team.id} className={styles.teamRow}>
              <strong>{team.name}</strong>
              <Badge tone="outline">{team.key}</Badge>
              <Badge>{team.members?.[user.uid]?.role ?? 'viewer'}</Badge>
              {team.isPublic && <Badge tone="outline">public demo</Badge>}
            </li>
          ))}
        </ul>
        <Link to="/profile/settings">Create or join a team →</Link>
      </section>
    </div>
  )
}
