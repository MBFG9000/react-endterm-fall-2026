import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useWorkspace } from '../hooks/useWorkspace'
import { useFetch } from '../hooks/useFetch'
import { useToast } from '../hooks/useToast'
import { createTask } from '../services/tasksService'
import { getSprints } from '../services/sprintsService'
import PageHeader from '../components/PageHeader/PageHeader'
import TaskForm from '../components/TaskForm/TaskForm'
import EmptyState from '../components/EmptyState/EmptyState'
import Spinner from '../components/Spinner/Spinner'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

// Protected route: /tasks/new
export default function CreateTaskPage() {
  useDocumentTitle('New task')
  const navigate = useNavigate()
  const toast = useToast()
  const { user } = useAuth()
  const { currentTeam, currentTeamId, members, canEdit, isLoading } = useWorkspace()
  const sprints = useFetch(() => (currentTeamId ? getSprints(currentTeamId) : Promise.resolve(null)), [currentTeamId])

  if (isLoading && !currentTeam) return <Spinner label="Loading workspace…" />
  if (!currentTeam || !canEdit) {
    return (
      <EmptyState
        title="You can't add tasks here"
        message="Only team members can create tasks. Pick one of your teams in the header."
        action={<Link to="/tasks">Back to tasks</Link>}
      />
    )
  }
  if (sprints.isLoading && !sprints.data) return <Spinner />

  async function handleSubmit(values) {
    try {
      const taskId = await createTask(currentTeam, values, user)
      toast.success('Task created')
      navigate(`/tasks/${taskId}`)
    } catch (error) {
      toast.error(error)
    }
  }

  return (
    <>
      <PageHeader eyebrow="Backlog" title="New task" subtitle={`in ${currentTeam.name}`} />
      <TaskForm
        members={members}
        sprints={sprints.data?.items ?? []}
        defaultReporterId={user.uid}
        submitLabel="Create task"
        onSubmit={handleSubmit}
        onCancel={() => navigate('/tasks')}
      />
    </>
  )
}
