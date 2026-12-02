import { useState } from 'react'
import FormField from '../FormField/FormField'
import Input from '../Input/Input'
import Button from '../Button/Button'
import { validateWorklog } from '../../utils/validators'
import { todayInputValue } from '../../utils/formatters'
import { useToast } from '../../hooks/useToast'
import styles from './LogTimeForm.module.css'

/** Hours + date + note. onSubmit(values) saves (worklog + spentHours in a transaction). */
export default function LogTimeForm({ onSubmit, onCancel }) {
  const toast = useToast()
  const [values, setValues] = useState({ hours: '1', date: todayInputValue(), note: '' })
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setValues((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const formErrors = validateWorklog(values)
    setErrors(formErrors)
    if (Object.keys(formErrors).length > 0) return
    setIsSaving(true)
    try {
      await onSubmit({ ...values, hours: Number(values.hours) })
      setValues({ hours: '1', date: todayInputValue(), note: '' })
    } catch (error) {
      toast.error(error)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className={styles.grid}>
        <FormField id="log-hours" label="Hours" error={errors.hours}>
          {(props) => (
            <Input {...props} type="number" name="hours" min="0.25" max="24" step="0.25" value={values.hours} onChange={handleChange} />
          )}
        </FormField>
        <FormField id="log-date" label="Date" error={errors.date}>
          {(props) => <Input {...props} type="date" name="date" value={values.date} onChange={handleChange} />}
        </FormField>
      </div>
      <FormField
        id="log-note"
        name="note"
        label="Note (optional)"
        maxLength={200}
        value={values.note}
        onChange={handleChange}
        error={errors.note}
      />
      <div className={styles.actions}>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={isSaving}>
            Cancel
          </Button>
        )}
        <Button type="submit" isLoading={isSaving}>
          Log time
        </Button>
      </div>
    </form>
  )
}
