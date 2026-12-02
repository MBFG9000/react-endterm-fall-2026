import {
  collection,
  query,
  where,
  limit,
  getAggregateFromServer,
  count,
  sum,
  Timestamp,
} from 'firebase/firestore'
import { db } from './firebase'
import { readDocs, docToObject } from './firestoreUtils'
import * as cache from './cache'
import { OPEN_STATUSES, TASK_PRIORITIES, TASK_STATUSES } from '../utils/constants'
import { percent } from '../utils/formatters'

// Dashboard numbers are calculated BY FIRESTORE (aggregation queries):
// we never download all tasks to count them in the browser.

const tasksCol = collection(db, 'tasks')
const round = (n) => Math.round((n || 0) * 10) / 10
const MAX_WORKLOAD_MEMBERS = 30

function aggregate(filters, spec) {
  return getAggregateFromServer(query(tasksCol, ...filters), spec).then((snapshot) => snapshot.data())
}

async function getActiveSprint(teamId) {
  const { snapshot } = await readDocs(
    query(collection(db, 'sprints'), where('teamId', '==', teamId), where('status', '==', 'active'), limit(1)),
  ).catch(() => ({ snapshot: { docs: [] } }))
  return snapshot.docs[0] ? docToObject(snapshot.docs[0]) : null
}

/**
 * @param {string} teamId
 * @param {string|null} sprintId   null = whole team
 * @param {{uid: string, name: string}[]} members
 */
export function getDashboardStats(teamId, sprintId, members) {
  return cache.cached(`stats:${teamId}:${sprintId || 'all'}`, async () => {
    const base = [where('teamId', '==', teamId)]
    if (sprintId) base.push(where('sprintId', '==', sprintId))

    const workloadMembers = members.slice(0, MAX_WORKLOAD_MEMBERS)

    const [statusRows, priorityRows, overdue, workloadRows, activeSprint] = await Promise.all([
      // One aggregation per status: count + planned hours + spent hours.
      Promise.all(
        TASK_STATUSES.map((s) =>
          aggregate([...base, where('status', '==', s.value)], {
            count: count(),
            estimate: sum('estimateHours'),
            spent: sum('spentHours'),
          }),
        ),
      ),
      Promise.all(TASK_PRIORITIES.map((p) => aggregate([...base, where('priority', '==', p.value)], { count: count() }))),
      aggregate([...base, where('status', 'in', OPEN_STATUSES), where('dueDate', '<', Timestamp.now())], {
        count: count(),
      }),
      // Workload: open tasks + estimated hours for each member (and unassigned).
      Promise.all(
        [...workloadMembers.map((m) => m.uid), null].map((uid) =>
          aggregate([...base, where('assigneeId', '==', uid), where('status', 'in', OPEN_STATUSES)], {
            count: count(),
            estimate: sum('estimateHours'),
          }),
        ),
      ),
      sprintId ? null : getActiveSprint(teamId),
    ])

    const byStatus = TASK_STATUSES.map((s, i) => ({ ...s, count: statusRows[i].count }))
    const total = byStatus.reduce((acc, s) => acc + s.count, 0)
    const done = byStatus.find((s) => s.value === 'done').count
    const hoursLogged = statusRows.reduce((acc, row) => acc + (row.spent || 0), 0)
    const hoursEstimated = statusRows.reduce((acc, row) => acc + (row.estimate || 0), 0)

    const workload = [...workloadMembers, { uid: 'none', name: 'Unassigned' }]
      .map((m, i) => ({ uid: m.uid, name: m.name, openTasks: workloadRows[i].count, hours: round(workloadRows[i].estimate) }))
      .filter((row) => row.openTasks > 0)
      .sort((a, b) => b.openTasks - a.openTasks)

    let activeSprintProgress = null
    if (activeSprint) {
      const [all, doneInSprint] = await Promise.all([
        aggregate([where('teamId', '==', teamId), where('sprintId', '==', activeSprint.id)], { count: count() }),
        aggregate(
          [where('teamId', '==', teamId), where('sprintId', '==', activeSprint.id), where('status', '==', 'done')],
          { count: count() },
        ),
      ])
      activeSprintProgress = {
        sprintId: activeSprint.id,
        name: activeSprint.name,
        total: all.count,
        done: doneInSprint.count,
        percent: percent(doneInSprint.count, all.count),
      }
    }

    return {
      total,
      open: total - done,
      done,
      overdue: overdue.count,
      completionRate: percent(done, total),
      hoursLogged: round(hoursLogged),
      hoursEstimated: round(hoursEstimated),
      byStatus,
      byPriority: TASK_PRIORITIES.map((p, i) => ({ ...p, count: priorityRows[i].count })),
      workload,
      activeSprintProgress,
    }
  })
}

/** Personal numbers for the profile page. */
export function getMyTaskStats(teamId, uid) {
  return cache.cached(`my:stats:${teamId}:${uid}`, async () => {
    const mine = [where('teamId', '==', teamId), where('assigneeId', '==', uid)]
    const [open, done] = await Promise.all([
      aggregate([...mine, where('status', 'in', OPEN_STATUSES)], { count: count() }),
      aggregate([...mine, where('status', '==', 'done')], { count: count() }),
    ])
    return { open: open.count, done: done.count }
  })
}
