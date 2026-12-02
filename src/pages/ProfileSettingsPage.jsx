import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useWorkspace } from '../hooks/useWorkspace'
import { usePreferences } from '../hooks/usePreferences'
import { useToast } from '../hooks/useToast'
import Card from '../components/Card/Card'
import Button from '../components/Button/Button'
import Select from '../components/Select/Select'
import FormField from '../components/FormField/FormField'
import Badge from '../components/Badge/Badge'
import { validateInviteCode, validateTeam } from '../utils/validators'
import { PAGE_SIZES } from '../utils/constants'
import styles from './ProfilePages.module.css'

const THEME_OPTIONS = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]
const PAGE_SIZE_OPTIONS = PAGE_SIZES.map((n) => ({ value: String(n), label: `${n} tasks per page` }))

// /profile/settings: preferences + my teams (create team, join by code, show invite code).
export default function ProfileSettingsPage() {
  const toast = useToast()
  const { theme, pageSize, setTheme, setPageSize } = usePreferences()

  async function save(change) {
    try {
      await change()
      toast.success('Preference saved')
    } catch (error) {
      toast.error(error)
    }
  }

  return (
    <div className={styles.stack}>
      <Card as="section" aria-labelledby="prefs-title">
        <h2 id="prefs-title">Preferences</h2>
        <div className={styles.formGrid}>
          <FormField id="pref-theme" label="Theme">
            {(props) => <Select {...props} options={THEME_OPTIONS} value={theme} onChange={(e) => save(() => setTheme(e.target.value))} />}
          </FormField>
          <FormField id="pref-page-size" label="Default page size">
            {(props) => (
              <Select
                {...props}
                options={PAGE_SIZE_OPTIONS}
                value={String(pageSize)}
                onChange={(e) => save(() => setPageSize(Number(e.target.value)))}
              />
            )}
          </FormField>
        </div>
      </Card>

      <TeamsSection />
    </div>
  )
}

function TeamsSection() {
  const { user } = useAuth()
  const { teams, createTeam, joinTeam } = useWorkspace()
  const toast = useToast()

  const [teamValues, setTeamValues] = useState({ name: '', key: '' })
  const [teamErrors, setTeamErrors] = useState({})
  const [creating, setCreating] = useState(false)

  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState(null)
  const [joining, setJoining] = useState(false)

  async function handleCreate(event) {
    event.preventDefault()
    const errors = validateTeam(teamValues)
    setTeamErrors(errors)
    if (Object.keys(errors).length > 0) return
    setCreating(true)
    try {
      await createTeam(teamValues)
      toast.success(`Team "${teamValues.name}" created`)
      setTeamValues({ name: '', key: '' })
    } catch (error) {
      toast.error(error)
    } finally {
      setCreating(false)
    }
  }

  async function handleJoin(event) {
    event.preventDefault()
    const error = validateInviteCode(code)
    setCodeError(error)
    if (error) return
    setJoining(true)
    try {
      await joinTeam(code)
      toast.success('You joined the team')
      setCode('')
    } catch (e) {
      toast.error(e)
    } finally {
      setJoining(false)
    }
  }

  async function copyCode(inviteCode) {
    try {
      await navigator.clipboard.writeText(inviteCode)
      toast.success('Invite code copied')
    } catch {
      toast.info(`Invite code: ${inviteCode}`)
    }
  }

  return (
    <>
      <Card as="section" aria-labelledby="teams-title">
        <h2 id="teams-title">My teams</h2>
        <ul className={styles.teamList}>
          {teams.map((team) => {
            const role = team.members?.[user.uid]?.role
            const canInvite = (role === 'owner' || role === 'admin') && team.inviteCode
            return (
              <li key={team.id} className={styles.teamRow}>
                <strong>{team.name}</strong>
                <Badge tone="outline">{team.key}</Badge>
                <Badge>{role}</Badge>
                <span className={styles.muted}>{team.memberIds.length} members</span>
                {canInvite && (
                  <span className={styles.invite}>
                    Invite code: <code>{team.inviteCode}</code>
                    <Button variant="ghost" onClick={() => copyCode(team.inviteCode)}>
                      Copy
                    </Button>
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </Card>

      <div className={styles.twoCols}>
        <Card as="section" aria-labelledby="create-team-title">
          <h2 id="create-team-title">Create a team</h2>
          <form onSubmit={handleCreate} noValidate>
            <FormField
              id="team-name"
              label="Team name"
              value={teamValues.name}
              onChange={(e) => setTeamValues((v) => ({ ...v, name: e.target.value }))}
              error={teamErrors.name}
            />
            <FormField
              id="team-key"
              label="Key (prefix for task keys)"
              hint="2–5 letters, e.g. WEB → WEB-1, WEB-2"
              value={teamValues.key}
              maxLength={5}
              onChange={(e) => setTeamValues((v) => ({ ...v, key: e.target.value.toUpperCase() }))}
              error={teamErrors.key}
            />
            <Button type="submit" isLoading={creating}>
              Create team
            </Button>
          </form>
        </Card>

        <Card as="section" aria-labelledby="join-team-title">
          <h2 id="join-team-title">Join with an invite code</h2>
          <form onSubmit={handleJoin} noValidate>
            <FormField
              id="invite-code"
              label="Invite code"
              hint="Ask a team owner for the code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              error={codeError}
            />
            <Button type="submit" isLoading={joining}>
              Join team
            </Button>
          </form>
        </Card>
      </div>
    </>
  )
}
