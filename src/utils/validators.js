// Pure functions: take form values, return { fieldName: 'error message' }.
// An empty object means the form is valid.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const HAS_NUMBER_RE = /\d/
const HAS_SPECIAL_RE = /[^A-Za-z0-9]/

export function validateEmail(email) {
  if (!email.trim()) return 'Email is required.'
  if (!EMAIL_RE.test(email.trim())) return 'Enter a valid email, like name@example.com.'
  return null
}

// The same rules as validatePassword, as a checklist the signup form shows live.
export function passwordChecks(password) {
  return [
    { label: '8+ characters', ok: password.length >= 8 },
    { label: 'a number', ok: HAS_NUMBER_RE.test(password) },
    { label: 'a symbol (! @ # $ …)', ok: HAS_SPECIAL_RE.test(password) },
  ]
}

export function validatePassword(password) {
  if (!password) return 'Password is required.'
  if (password.length < 8) return 'Password must be at least 8 characters.'
  if (!HAS_NUMBER_RE.test(password)) return 'Password must contain at least one number.'
  if (!HAS_SPECIAL_RE.test(password)) return 'Password must contain at least one special character (e.g. ! @ # $).'
  return null
}

export function validateSignup({ name, email, password, confirmPassword }) {
  const errors = {}
  if (!name.trim()) errors.name = 'Name is required.'
  const emailError = validateEmail(email)
  if (emailError) errors.email = emailError
  const passwordError = validatePassword(password)
  if (passwordError) errors.password = passwordError
  if (!confirmPassword) errors.confirmPassword = 'Please repeat the password.'
  else if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match.'
  return errors
}

// Login only checks that fields are filled — the real check is done by Firebase.
export function validateLogin({ email, password }) {
  const errors = {}
  const emailError = validateEmail(email)
  if (emailError) errors.email = emailError
  if (!password) errors.password = 'Password is required.'
  return errors
}

// ---------- tasks ----------

const isValidDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))

export function validateTask(values) {
  const errors = {}
  const title = values.title.trim()
  if (title.length < 3) errors.title = 'Title must be at least 3 characters.'
  else if (title.length > 120) errors.title = 'Title must be at most 120 characters.'
  if (values.description.length > 5000) errors.description = 'Description is too long (max 5000).'
  if (!values.status) errors.status = 'Choose a status.'
  if (!values.priority) errors.priority = 'Choose a priority.'
  if (!values.type) errors.type = 'Choose a type.'
  const estimate = Number(values.estimateHours)
  if (values.estimateHours === '' || Number.isNaN(estimate)) errors.estimateHours = 'Enter an estimate in hours.'
  else if (estimate < 0 || estimate > 1000) errors.estimateHours = 'Estimate must be between 0 and 1000 hours.'
  if (!isValidDate(values.dueDate)) errors.dueDate = 'Due date is required.'
  if (values.labels.length > 10) errors.labels = 'At most 10 labels.'
  if (values.labels.some((label) => label.length > 20)) errors.labels = 'Each label can be at most 20 characters.'
  return errors
}

/** "ui, bug fix , ,api" -> ['ui', 'bug-fix', 'api'] */
export function parseLabels(text) {
  const labels = text
    .split(',')
    .map((label) => label.trim().toLowerCase().replace(/\s+/g, '-'))
    .filter(Boolean)
  return [...new Set(labels)]
}

// ---------- sprints ----------

export function validateSprint(values) {
  const errors = {}
  const name = values.name.trim()
  if (name.length < 3) errors.name = 'Name must be at least 3 characters.'
  else if (name.length > 60) errors.name = 'Name must be at most 60 characters.'
  if (values.goal.length > 200) errors.goal = 'Goal must be at most 200 characters.'
  if (!isValidDate(values.startDate)) errors.startDate = 'Start date is required.'
  if (!isValidDate(values.endDate)) errors.endDate = 'End date is required.'
  else if (isValidDate(values.startDate) && values.endDate <= values.startDate) {
    errors.endDate = 'End date must be after the start date.'
  }
  const capacity = Number(values.capacityHours)
  if (values.capacityHours === '' || Number.isNaN(capacity) || capacity <= 0) {
    errors.capacityHours = 'Capacity must be more than 0 hours.'
  }
  return errors
}

// ---------- worklogs / comments / teams ----------

export function validateWorklog(values) {
  const errors = {}
  const hours = Number(values.hours)
  if (values.hours === '' || Number.isNaN(hours) || hours < 0.25 || hours > 24) {
    errors.hours = 'Hours must be between 0.25 and 24.'
  }
  if (!isValidDate(values.date)) errors.date = 'Date is required.'
  if (values.note.length > 200) errors.note = 'Note must be at most 200 characters.'
  return errors
}

export function validateComment(text) {
  const trimmed = text.trim()
  if (!trimmed) return 'Comment cannot be empty.'
  if (trimmed.length > 1000) return 'Comment must be at most 1000 characters.'
  return null
}

export function validateTeam(values) {
  const errors = {}
  const name = values.name.trim()
  if (name.length < 3 || name.length > 40) errors.name = 'Team name must be 3–40 characters.'
  if (!/^[A-Za-z]{2,5}$/.test(values.key.trim())) errors.key = 'Key must be 2–5 letters, e.g. WEB.'
  return errors
}

export function validateInviteCode(code) {
  if (!/^[A-Za-z0-9]{6,12}$/.test(code.trim())) return 'Enter the code you got from a teammate (letters and digits).'
  return null
}
