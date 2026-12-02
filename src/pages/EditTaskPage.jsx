import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useFetch } from '../hooks/useFetch'
import { useToast } from '../hooks/useToast'
import { getTaskById, updateTask } from '../services/tasksService'
import { getTeamById, getMemberList } from '../services/teamsService'
import { getSprints } from '../services/sprintsService'
import PageHeader from '../components/PageHeader/PageHeader'
import TaskForm from '../components/TaskForm/TaskForm'
import EmptyState from '../components/EmptyState/EmptyState'
import ErrorMessage from '../components/ErrorMessage/ErrorMessage'
import Spinner from '../components/Spinner/Spinner'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

// Protected, dynamic route: /tasks/:taskId/edit
export default function EditTaskPage() {
  useDocumentTitle('Edit task')
  const { taskId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { user } = useAuth()

  const taskQuery = useFetch(() => getTaskById(taskId), [taskId])
  const task = taskQuery.data?.task ?? null
  const teamId = task?.teamId ?? null
  const teamQuery = useFetch(() => (teamId ? getTeamById(teamId) : Promise.resolve(null)), [teamId])
  const sprintsQuery = useFetch(() => (teamId ? getSprints(teamId) : Promise.resolve(null)), [teamId])

  if (taskQuery.error) return <ErrorMessage error={taskQuery.error} onRetry={taskQuery.refetch} />
  if (taskQuery.isLoading) return <Spinner />
  if (!task) {
    return <EmptyState title="Task not found" message="It may have been deleted." action={<Link to="/tasks">Back to tasks</Link>} />
  }
  if (teamQuery.error) return <ErrorMessage error={teamQuery.error} onRetry={teamQuery.refetch} />
  if (teamQuery.isLoading || sprintsQuery.isLoading) return <Spinner />

  const team = teamQuery.data
  if (!team?.members?.[user.uid]) {
    return (
      <EmptyState
        title="Read-only"
        message="Only members of this team can edit its tasks."
        action={<Link to={`/tasks/${task.id}`}>Back to the task</Link>}
      />
    )
  }

  const sprints = sprintsQuery.data?.items ?? []

  async function handleSubmit(values) {
    try {
      const sprintNames = Object.fromEntries(sprints.map((s) => [s.id, s.name]))
      await updateTask(task, values, user, { team, sprintNames })
      toast.success('Changes saved')
      navigate(`/tasks/${task.id}`)
    } catch (error) {
      toast.error(error)
    }
  }

  return (
    <>
      <PageHeader eyebrow={task.key} title="Edit task" subtitle={task.title} />
      <TaskForm
        task={task}
        members={getMemberList(team)}
        sprints={sprints}
        defaultReporterId={user.uid}
        submitLabel="Save changes"
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/tasks/${task.id}`)}
      />
    </>
  )
}
