import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import * as sprintsService from '../services/sprintsService'
import * as tasksService from '../services/tasksService'
import * as worklogsService from '../services/worklogsService'
import { OfflineError } from '../services/firestoreUtils'
import { TASK_STATUSES } from '../utils/constants'
import { percent } from '../utils/formatters'
import { useToast } from './useToast'

/**
 * All business logic of the sprint page:
 * real-time sprint + its tasks + backlog, capacity, add/remove, start,
 * Kanban moves (optimistic with rollback), log time, complete with report.
 */
export function useSprintPlanning(sprintId) {
  const user = useSelector((state) => state.auth.user)
  const teams = useSelector((state) => state.workspace.teams)
  const toast = useToast()

  const [sprint, setSprint] = useState(undefined) // undefined = loading, null = not found
  const [sprintTasks, setSprintTasks] = useState([])
  const [backlog, setBacklog] = useState([])
  const [error, setError] = useState(null)
  const [overrides, setOverrides] = useState({}) // taskId -> status while a move is saving
  const [busy, setBusy] = useState(null) // 'start' | 'complete' | taskId being added/removed

  // 1) the sprint document, live
  useEffect(
    () =>
      sprintsService.subscribeToSprint(
        sprintId,
        (data, fromCache) => {
          if (!data && fromCache && !navigator.onLine) setError(new OfflineError())
          else setSprint(data)
        },
        setError,
      ),
    [sprintId],
  )

  const teamId = sprint?.teamId
  const status = sprint?.status

  // 2) tasks in this sprint, live (onSnapshot)
  useEffect(() => {
    if (!teamId) return undefined
    return tasksService.subscribeToSprintTasks(teamId, sprintId, setSprintTasks, setError)
  }, [teamId, sprintId])

  // 3) backlog, live — only needed while planning
  useEffect(() => {
    if (!teamId || status !== 'planned') return undefined
    return tasksService.subscribeToBacklog(teamId, setBacklog, setError)
  }, [teamId, status])

  const team = teams.find((t) => t.id === teamId) ?? null
  const canEdit = Boolean(user && team?.members?.[user.uid])

  // Tasks as the user should see them right now (optimistic status applied).
  const tasks = useMemo(
    () => sprintTasks.map((t) => (overrides[t.id] ? { ...t, status: overrides[t.id] } : t)),
    [sprintTasks, overrides],
  )

  // useMemo: derived numbers, recalculated only when tasks or capacity change.
  const capacity = useMemo(() => {
    const plannedHours = tasks.reduce((sum, t) => sum + (t.estimateHours || 0), 0)
    const capacityHours = sprint?.capacityHours || 0
    return {
      plannedHours: Math.round(plannedHours * 10) / 10,
      capacityHours,
      percent: percent(plannedHours, capacityHours),
      isOver: plannedHours > capacityHours,
    }
  }, [tasks, sprint?.capacityHours])

  const columns = useMemo(
    () => TASK_STATUSES.map((s) => ({ ...s, tasks: tasks.filter((t) => t.status === s.value) })),
    [tasks],
  )

  const reportPreview = useMemo(() => sprintsService.calculateSprintReport(tasks), [tasks])

  const addTask = useCallback(
    async (task) => {
      setBusy(task.id)
      try {
        await sprintsService.addTaskToSprint(task, sprint, user)
      } catch (e) {
        toast.error(e)
      } finally {
        setBusy(null)
      }
    },
    [sprint, user, toast],
  )

  const removeTask = useCallback(
    async (task) => {
      setBusy(task.id)
      try {
        await sprintsService.removeTaskFromSprint(task, sprint, user)
      } catch (e) {
        toast.error(e)
      } finally {
        setBusy(null)
      }
    },
    [sprint, user, toast],
  )

  const start = useCallback(async () => {
    setBusy('start')
    try {
      await sprintsService.startSprint(sprint)
      toast.success('Sprint started — good luck!')
    } catch (e) {
      toast.error(e)
    } finally {
      setBusy(null)
    }
  }, [sprint, toast])

  const complete = useCallback(async () => {
    setBusy('complete')
    try {
      await sprintsService.completeSprint(sprint, tasks)
      toast.success('Sprint completed. Unfinished tasks went back to the backlog.')
    } catch (e) {
      toast.error(e)
    } finally {
      setBusy(null)
    }
  }, [sprint, tasks, toast])

  /**
   * Kanban move. OPTIMISTIC: the card moves immediately; if saving fails we
   * remove the override, so the card jumps back (rollback) and show an error.
   */
  const moveTask = useCallback(
    async (taskId, newStatus) => {
      const task = sprintTasks.find((t) => t.id === taskId)
      if (!task || (overrides[taskId] ?? task.status) === newStatus) return
      setOverrides((prev) => ({ ...prev, [taskId]: newStatus }))
      try {
        await tasksService.moveTask(task, newStatus, user)
      } catch (e) {
        toast.error(`Could not move ${task.key}: ${e.message}`)
      } finally {
        setOverrides((prev) => {
          const next = { ...prev }
          delete next[taskId]
          return next
        })
      }
    },
    [sprintTasks, overrides, user, toast],
  )

  const logTime = useCallback(
    async (task, values) => {
      await worklogsService.addWorklog(task, user, values)
      toast.success(`Logged ${values.hours}h on ${task.key}`)
    },
    [user, toast],
  )

  return {
    sprint,
    team,
    tasks,
    backlog,
    columns,
    capacity,
    reportPreview,
    error,
    busy,
    canEdit,
    isLoading: sprint === undefined && !error,
    addTask,
    removeTask,
    start,
    complete,
    moveTask,
    logTime,
  }
}
