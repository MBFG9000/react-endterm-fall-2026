// Small pure helpers for showing data. Dates in the app are numbers (milliseconds).

// "Anna Smith" -> "AS", "anna@mail.com" -> "A"
export function getInitials(nameOrEmail = '') {
  const words = nameOrEmail.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  return words
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatDate(ms) {
  return ms ? dateFormat.format(new Date(ms)) : '—'
}

export function formatDateTime(ms) {
  return ms ? dateTimeFormat.format(new Date(ms)) : '—'
}

export function formatHours(hours) {
  const value = Number(hours) || 0
  return `${Math.round(value * 100) / 100}h`
}

/** ms -> 'YYYY-MM-DD' for <input type="date"> (local time). */
export function toDateInputValue(ms) {
  if (!ms) return ''
  const d = new Date(ms)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayInputValue() {
  return toDateInputValue(Date.now())
}

/** Overdue = past due date and not done yet. */
export function isOverdue(task, now = Date.now()) {
  return Boolean(task?.dueDate) && task.status !== 'done' && task.dueDate < now
}

/** Monday 00:00 of the current week, in ms. */
export function startOfWeek(now = new Date()) {
  const d = new Date(now)
  const day = (d.getDay() + 6) % 7 // Monday = 0
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - day)
  return d.getTime()
}

export function percent(part, total) {
  if (!total) return 0
  return Math.round((part / total) * 100)
}
