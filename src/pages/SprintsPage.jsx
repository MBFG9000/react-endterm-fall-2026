import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useWorkspace } from '../hooks/useWorkspace'
import { useFetch } from '../hooks/useFetch'
import { useToast } from '../hooks/useToast'
import { getSprints, createSprint, updateSprint, deleteSprint } from '../services/sprintsService'
import PageHeader from '../components/PageHeader/PageHeader'
import Button from '../components/Button/Button'
import Badge from '../components/Badge/Badge'
import Card from '../components/Card/Card'
import Modal from '../components/Modal/Modal'
import ConfirmDialog from '../components/ConfirmDialog/ConfirmDialog'
import SprintForm from '../components/SprintForm/SprintForm'
import EmptyState from '../components/EmptyState/EmptyState'
import ErrorMessage from '../components/ErrorMessage/ErrorMessage'
import OfflineNotice from '../components/OfflineNotice/OfflineNotice'
import { SkeletonList } from '../components/Skeleton/Skeleton'
import Spinner from '../components/Spinner/Spinner'
import { SPRINT_STATUSES, SPRINT_TONES, labelOf } from '../utils/constants'
import { formatDate, formatHours } from '../utils/formatters'
import styles from './SprintsPage.module.css'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

// Secondary entity: full CRUD. Lazy + protected route: /sprints
export default function SprintsPage() {
  useDocumentTitle('Sprints')
  const { user } = useAuth()
  const toast = useToast()
  const { currentTeam, currentTeamId, canEdit, isAdmin, isLoading: teamsLoading } = useWorkspace()
  const sprints = useFetch(() => (currentTeamId ? getSprints(currentTeamId) : Promise.resolve(null)), [currentTeamId])

  // Local UI state: which modal is open.
  const [formSprint, setFormSprint] = useState(null) // null = closed, {} = create, sprint = edit
  const [toDelete, setToDelete] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  if (teamsLoading && !currentTeam) return <Spinner label="Loading workspace…" />
  if (!currentTeam) {
    return <EmptyState title="No team yet" message="Create or join a team in settings." action={<Link to="/profile/settings">Open settings</Link>} />
  }

  const items = sprints.data?.items ?? []
  const isEditing = Boolean(formSprint?.id)

  async function handleSave(values) {
    try {
      if (isEditing) {
        await updateSprint(formSprint.id, values)
        toast.success('Sprint updated')
      } else {
        await createSprint(currentTeamId, values, user)
        toast.success('Sprint created')
      }
      setFormSprint(null)
      sprints.refetch()
    } catch (error) {
      toast.error(error)
    }
  }

  async function handleDelete() {
    setIsDeleting(true)
    try {
      await deleteSprint(toDelete)
      toast.success(`Sprint "${toDelete.name}" deleted`)
      setToDelete(null)
      sprints.refetch()
    } catch (error) {
      toast.error(error)
    } finally {
      setIsDeleting(false)
    }
  }

  // Rules: delete only planned sprints, by the creator or an owner/admin.
  const canDelete = (sprint) => canEdit && sprint.status === 'planned' && (sprint.createdBy === user.uid || isAdmin)

  return (
    <>
      <PageHeader
        eyebrow="Planning"
        title="Sprints"
        subtitle={`Plan the work of ${currentTeam.name} in time boxes.`}
        actions={canEdit && <Button onClick={() => setFormSprint({})}>+ New sprint</Button>}
      />
      <OfflineNotice show={sprints.data?.fromCache} />

      {sprints.error ? (
        <ErrorMessage error={sprints.error} onRetry={sprints.refetch} title="Could not load sprints" />
      ) : sprints.isLoading && !sprints.data ? (
        <SkeletonList count={3} height={120} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No sprints yet"
          message="Create the first sprint, then add tasks from the backlog."
          action={canEdit && <Button onClick={() => setFormSprint({})}>Create sprint</Button>}
        />
      ) : (
        <ul className={styles.grid}>
          {items.map((sprint) => (
            <Card as="li" key={sprint.id} className={`${styles.card} ${sprint.status === 'active' ? styles.active : ''}`}>
              <div className={styles.top}>
                <Badge tone={SPRINT_TONES[sprint.status]}>
                  {labelOf(SPRINT_STATUSES, sprint.status)}
                </Badge>
                <span className={styles.dates}>
                  {formatDate(sprint.startDate)} – {formatDate(sprint.endDate)}
                </span>
              </div>
              <h2 className={styles.name}>
                <Link to={`/sprints/${sprint.id}`}>{sprint.name}</Link>
              </h2>
              {sprint.goal && <p className={styles.goal}>{sprint.goal}</p>}
              <p className={styles.capacity}>Capacity: {formatHours(sprint.capacityHours)}</p>
              {sprint.report && (
                <p className={styles.capacity}>
                  Result: {sprint.report.completedTasks}/{sprint.report.totalTasks} tasks · {sprint.report.completionRate}%
                </p>
              )}
              <div className={styles.actions}>
                <Link to={`/sprints/${sprint.id}`} className={styles.open}>
                  {sprint.status === 'planned' ? 'Plan' : sprint.status === 'active' ? 'Open board' : 'View report'}
                </Link>
                {canEdit && sprint.status !== 'completed' && (
                  <Button variant="ghost" onClick={() => setFormSprint(sprint)}>
                    Edit
                  </Button>
                )}
                {canDelete(sprint) && (
                  <Button variant="ghost" onClick={() => setToDelete(sprint)}>
                    Delete
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </ul>
      )}

      <Modal isOpen={formSprint !== null} title={isEditing ? 'Edit sprint' : 'New sprint'} onClose={() => setFormSprint(null)}>
        {/* key: a fresh form (fresh state) for every sprint we open */}
        <SprintForm key={formSprint?.id ?? 'new'} sprint={isEditing ? formSprint : null} onSubmit={handleSave} onCancel={() => setFormSprint(null)} />
      </Modal>

      <ConfirmDialog
        isOpen={toDelete !== null}
        title={`Delete "${toDelete?.name}"?`}
        message="Tasks in this sprint will go back to the backlog."
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  )
}
