import { useCallback, useMemo } from 'react'
import { useSelector } from 'react-redux'
import { useFetch } from './useFetch'
import { useToast } from './useToast'
import * as tasksService from '../services/tasksService'
import * as worklogsService from '../services/worklogsService'
import * as commentsService from '../services/commentsService'
import { getHistory } from '../services/historyService'
import { getTeamById, getMemberName } from '../services/teamsService'
import { getSprints } from '../services/sprintsService'

/** Everything the task details page needs, plus its actions. */
export function useTaskDetails(taskId) {
  const user = useSelector((state) => state.auth.user)
  const toast = useToast()

  const taskQuery = useFetch(() => tasksService.getTaskById(taskId), [taskId])
  const task = taskQuery.data?.task ?? null
  const teamId = task?.teamId ?? null

  const teamQuery = useFetch(() => (teamId ? getTeamById(teamId) : Promise.resolve(null)), [teamId])
  const sprintsQuery = useFetch(() => (teamId ? getSprints(teamId) : Promise.resolve(null)), [teamId])
  const worklogsQuery = useFetch(() => worklogsService.getWorklogs(taskId), [taskId])
  const commentsQuery = useFetch(() => commentsService.getComments(taskId), [taskId])
  const historyQuery = useFetch(() => getHistory(taskId), [taskId])

  const team = teamQuery.data
  const sprints = useMemo(() => sprintsQuery.data?.items ?? [], [sprintsQuery.data])
  const sprint = sprints.find((s) => s.id === task?.sprintId) ?? null

  const myRole = (user && team?.members?.[user.uid]?.role) || null
  const canEdit = Boolean(myRole)
  // Rules: delete only by the author or team owner/admin.
  const canDelete = canEdit && (task?.authorId === user?.uid || myRole === 'owner' || myRole === 'admin')

  const refetchTaskAndHistory = useCallback(() => {
    taskQuery.refetch()
    historyQuery.refetch()
  }, [taskQuery, historyQuery])

  const logTime = useCallback(
    async (values) => {
      await worklogsService.addWorklog(task, user, values)
      toast.success(`Logged ${values.hours}h`)
      taskQuery.refetch()
      worklogsQuery.refetch()
    },
    [task, user, toast, taskQuery, worklogsQuery],
  )

  const deleteWorklog = useCallback(
    async (worklog) => {
      try {
        await worklogsService.deleteWorklog(task, worklog)
        toast.success('Worklog deleted')
        taskQuery.refetch()
        worklogsQuery.refetch()
      } catch (e) {
        toast.error(e)
      }
    },
    [task, toast, taskQuery, worklogsQuery],
  )

  const addComment = useCallback(
    async (text) => {
      await commentsService.addComment(taskId, user, text)
      commentsQuery.refetch()
    },
    [taskId, user, commentsQuery],
  )

  const editComment = useCallback(
    async (commentId, text) => {
      await commentsService.updateComment(taskId, commentId, text)
      commentsQuery.refetch()
    },
    [taskId, commentsQuery],
  )

  const deleteComment = useCallback(
    async (commentId) => {
      try {
        await commentsService.deleteComment(taskId, commentId)
        commentsQuery.refetch()
      } catch (e) {
        toast.error(e)
      }
    },
    [taskId, commentsQuery, toast],
  )

  // Inline edit of one field (the small pencil next to it). Throws so the field can stay open on error.
  const updateField = useCallback(
    async (field, value) => {
      const sprintNames = Object.fromEntries(sprints.map((s) => [s.id, s.name]))
      try {
        const changed = await tasksService.updateTaskField(task, field, value, user, { team, sprintNames })
        if (changed) {
          toast.success('Saved')
          refetchTaskAndHistory()
        }
      } catch (e) {
        toast.error(e)
        throw e
      }
    },
    [task, user, team, sprints, toast, refetchTaskAndHistory],
  )

  const deleteTask = useCallback(() => tasksService.deleteTask(taskId), [taskId])

  return {
    task,
    taskQuery,
    team,
    sprint,
    sprints,
    worklogsQuery,
    commentsQuery,
    historyQuery,
    canEdit,
    canDelete,
    // Until the team/sprints arrive, names would show as "Unknown user" — the page shows "…" instead.
    isTeamLoading: Boolean(teamId) && teamQuery.isLoading && !teamQuery.data,
    isSprintsLoading: Boolean(teamId) && sprintsQuery.isLoading && !sprintsQuery.data,
    memberName: (uid) => getMemberName(team, uid),
    refetchTaskAndHistory,
    updateField,
    logTime,
    deleteWorklog,
    addComment,
    editComment,
    deleteComment,
    deleteTask,
  }
}
