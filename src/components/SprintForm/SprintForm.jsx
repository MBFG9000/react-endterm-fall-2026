import { useState } from 'react'
import FormField from '../FormField/FormField'
import TextArea from '../TextArea/TextArea'
import Input from '../Input/Input'
import Button from '../Button/Button'
import { validateSprint } from '../../utils/validators'
import { toDateInputValue } from '../../utils/formatters'
import styles from './SprintForm.module.css'

const TWO_WEEKS = 14 * 24 * 3600 * 1000

function toFormValues(sprint) {
  return {
    name: sprint?.name ?? '',
    goal: sprint?.goal ?? '',
    startDate: toDateInputValue(sprint?.startDate ?? Date.now()),
    endDate: toDateInputValue(sprint?.endDate ?? Date.now() + TWO_WEEKS),
    capacityHours: sprint ? String(sprint.capacityHours) : '80',
  }
}

/** Reusable create/edit sprint form (used inside a Modal). */
export default function SprintForm({ sprint, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(sprint))
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setValues((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const formErrors = validateSprint(values)
    setErrors(formErrors)
    if (Object.keys(formErrors).length > 0) return
    setIsSaving(true)
    try {
      await onSubmit(values)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormField id="sprint-name" name="name" label="Name" value={values.name} onChange={handleChange} error={errors.name} maxLength={60} />
      <FormField id="sprint-goal" label="Goal" hint="Optional, up to 200 characters" error={errors.goal}>
        {(props) => <TextArea {...props} name="goal" rows={2} maxLength={200} value={values.goal} onChange={handleChange} />}
      </FormField>
      <div className={styles.grid}>
        <FormField id="sprint-start" label="Start date" error={errors.startDate}>
          {(props) => <Input {...props} type="date" name="startDate" value={values.startDate} onChange={handleChange} />}
        </FormField>
        <FormField id="sprint-end" label="End date" error={errors.endDate}>
          {(props) => <Input {...props} type="date" name="endDate" value={values.endDate} onChange={handleChange} />}
        </FormField>
        <FormField id="sprint-capacity" label="Capacity (hours)" error={errors.capacityHours}>
          {(props) => (
            <Input {...props} type="number" min="1" step="1" name="capacityHours" value={values.capacityHours} onChange={handleChange} />
          )}
        </FormField>
      </div>
      <div className={styles.actions}>
        <Button variant="secondary" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSaving}>
          {sprint ? 'Save changes' : 'Create sprint'}
        </Button>
      </div>
    </form>
  )
}
