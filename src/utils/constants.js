// Fixed lists used by forms, filters, the Kanban board and validation.
// Keeping them in one place means the UI and the services always agree.

export const TASK_STATUSES = [
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'review', label: 'Review' },
  { value: 'done', label: 'Done' },
]

// priorityRank is stored on each task so we can sort by priority in Firestore.
export const TASK_PRIORITIES = [
  { value: 'low', label: 'Low', rank: 1 },
  { value: 'medium', label: 'Medium', rank: 2 },
  { value: 'high', label: 'High', rank: 3 },
  { value: 'critical', label: 'Critical', rank: 4 },
]

export const TASK_TYPES = [
  { value: 'task', label: 'Task' },
  { value: 'bug', label: 'Bug' },
  { value: 'feature', label: 'Feature' },
]

export const SPRINT_STATUSES = [
  { value: 'planned', label: 'Planned' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
]

// Badge color for each sprint status.
export const SPRINT_TONES = { planned: 'info', active: 'success', completed: 'neutral' }

export const SORT_FIELDS = [
  { value: 'createdAt', label: 'Created date' },
  { value: 'dueDate', label: 'Due date' },
  { value: 'priorityRank', label: 'Priority' },
  { value: 'estimateHours', label: 'Estimate' },
]

// Sort field + direction as one choice in the filter bar (value = "field:order").
export const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'dueDate:asc', label: 'Due soonest' },
  { value: 'dueDate:desc', label: 'Due latest' },
  { value: 'priorityRank:desc', label: 'Highest priority' },
  { value: 'priorityRank:asc', label: 'Lowest priority' },
  { value: 'estimateHours:desc', label: 'Biggest estimate' },
  { value: 'estimateHours:asc', label: 'Smallest estimate' },
]

// Shared demo account behind the "I am a test user" button (graders, demos).
// Public on purpose: it can only do what any signed-up user can do in the Demo Workspace.
export const TEST_USER = {
  name: 'Test User',
  email: 'test.user@teamtracker.demo',
  password: 'TestUser!2026',
}

// The public Demo Workspace (same id as in scripts/seed.mjs). Used as the first-visit team,
// so the task list can start loading before the team list arrives.
export const DEMO_TEAM_ID = 'demo-workspace'

// Multiples of 2 and 3, so full pages fill the 1-, 2- and 3-column card grids evenly.
export const PAGE_SIZES = [12, 24, 48]

export const DEFAULT_PAGE_SIZE = 12

export const OPEN_STATUSES = ['todo', 'in_progress', 'review']

export const MEMBER_ROLES = ['owner', 'admin', 'member']

// Special filter values (kept in the URL).
export const ASSIGNEE_ME = 'me'
export const ASSIGNEE_NONE = 'none'
export const SPRINT_BACKLOG = 'backlog'

export function labelOf(list, value) {
  return list.find((item) => item.value === value)?.label ?? value
}

export function priorityRankOf(priority) {
  return TASK_PRIORITIES.find((p) => p.value === priority)?.rank ?? 2
}
