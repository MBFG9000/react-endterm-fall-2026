import { useState } from 'react'
import FormField from '../FormField/FormField'
import Select from '../Select/Select'
import TextArea from '../TextArea/TextArea'
import Input from '../Input/Input'
import Button from '../Button/Button'
import { TASK_PRIORITIES, TASK_STATUSES, TASK_TYPES } from '../../utils/constants'
import { parseLabels, validateTask } from '../../utils/validators'
import { toDateInputValue } from '../../utils/formatters'
import styles from './TaskForm.module.css'

/** Initial form values: from an existing task (edit) or defaults (create). */
function toFormValues(task, defaultReporterId) {
  return {
    title: task?.title ?? '',
    description: task?.description ?? '',
    status: task?.status ?? 'todo',
    priority: task?.priority ?? 'medium',
    type: task?.type ?? 'task',
    labelsText: task?.labels?.join(', ') ?? '',
    assigneeId: task?.assigneeId ?? '',
    reporterId: task?.reporterId ?? defaultReporterId,
    sprintId: task?.sprintId ?? '',
    estimateHours: task ? String(task.estimateHours) : '4',
    dueDate: task ? toDateInputValue(task.dueDate) : toDateInputValue(Date.now() + 7 * 24 * 3600 * 1000),
  }
}

/**
 * Reusable create/edit form. It only collects + validates values;
 * the page decides what to do with them (onSubmit -> service).
 */
export default function TaskForm({ task, members, sprints, defaultReporterId, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(task, defaultReporterId))
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  const memberOptions = members.map((m) => ({ value: m.uid, label: m.name }))
  // Completed sprints are closed — tasks can only go to planned/active ones.
  const sprintOptions = sprints
    .filter((s) => s.status !== 'completed' || s.id === task?.sprintId)
    .map((s) => ({ value: s.id, label: `${s.name} (${s.status})` }))

  function handleChange(event) {
    const { name, value } = event.target
    setValues((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const prepared = { ...values, labels: parseLabels(values.labelsText) }
    const formErrors = validateTask(prepared)
    setErrors(formErrors)
    if (Object.keys(formErrors).length > 0) return
    setIsSaving(true)
    try {
      await onSubmit(prepared)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={styles.form}>
      <FormField id="title" name="title" label="Title" value={values.title} onChange={handleChange} error={errors.title} maxLength={120} />

      <FormField id="description" label="Description" error={errors.description}>
        {(props) => <TextArea {...props} name="description" rows={5} value={values.description} onChange={handleChange} />}
      </FormField>

      <div className={styles.grid}>
        <FormField id="status" label="Status" error={errors.status}>
          {(props) => <Select {...props} name="status" options={TASK_STATUSES} value={values.status} onChange={handleChange} />}
        </FormField>
        <FormField id="priority" label="Priority" error={errors.priority}>
          {(props) => <Select {...props} name="priority" options={TASK_PRIORITIES} value={values.priority} onChange={handleChange} />}
        </FormField>
        <FormField id="type" label="Type" error={errors.type}>
          {(props) => <Select {...props} name="type" options={TASK_TYPES} value={values.type} onChange={handleChange} />}
        </FormField>
        <FormField id="assigneeId" label="Assignee">
          {(props) => (
            <Select {...props} name="assigneeId" placeholder="Unassigned" options={memberOptions} value={values.assigneeId} onChange={handleChange} />
          )}
        </FormField>
        <FormField id="reporterId" label="Reporter">
          {(props) => <Select {...props} name="reporterId" options={memberOptions} value={values.reporterId} onChange={handleChange} />}
        </FormField>
        <FormField id="sprintId" label="Sprint">
          {(props) => (
            <Select {...props} name="sprintId" placeholder="Backlog (no sprint)" options={sprintOptions} value={values.sprintId} onChange={handleChange} />
          )}
        </FormField>
        <FormField id="estimateHours" label="Estimate (hours)" error={errors.estimateHours}>
          {(props) => (
            <Input {...props} name="estimateHours" type="number" min="0" max="1000" step="0.5" value={values.estimateHours} onChange={handleChange} />
          )}
        </FormField>
        <FormField id="dueDate" label="Due date" error={errors.dueDate}>
          {(props) => <Input {...props} name="dueDate" type="date" value={values.dueDate} onChange={handleChange} />}
        </FormField>
      </div>

      <FormField
        id="labelsText"
        name="labelsText"
        label="Labels"
        hint="Comma separated, e.g. ui, api, auth"
        value={values.labelsText}
        onChange={handleChange}
        error={errors.labels}
      />

      <div className={styles.actions}>
        <Button variant="secondary" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSaving}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
