import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useWorkspace } from '../../hooks/useWorkspace'
import styles from './TeamSwitcher.module.css'

/** Header select for the current team. Guests see the demo team as read-only. */
export default function TeamSwitcher() {
  const { teams, currentTeamId, switchTeam, canEdit, isLoading } = useWorkspace()
  const { user } = useAuth()

  if (isLoading && teams.length === 0) return <span className={styles.placeholder}>Loading teams…</span>
  if (teams.length === 0) return null

  return (
    <div className={styles.wrapper}>
      <label htmlFor="team-switcher" className="visually-hidden">
        Current team
      </label>
      <select
        id="team-switcher"
        className={styles.select}
        value={currentTeamId ?? ''}
        onChange={(e) => switchTeam(e.target.value)}
      >
        {teams.map((team) => (
          <option key={team.id} value={team.id}>
            {team.name}
          </option>
        ))}
      </select>
      {/* Guests: the chip says how to get edit rights (signing up joins the demo team). */}
      {!canEdit &&
        (user ? (
          <span className={styles.readonly}>read-only</span>
        ) : (
          <Link to="/signup" className={styles.readonly} title="Guests can only view. Sign up free to edit.">
            View only · Sign up to edit
          </Link>
        ))}
    </div>
  )
}
