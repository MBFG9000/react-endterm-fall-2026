import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon/Icon'
import styles from './InlineField.module.css'

/**
 * One property row (label + value) with a small pencil to change just this field.
 * Click the pencil → a select / date / number control appears → Save or Esc.
 *
 * type: 'select' | 'date' | 'number'
 * options: [{ value, label }] for selects; `placeholder` adds an empty option (e.g. "Unassigned").
 * onSave(value) returns a promise; on error the editor stays open.
 */
export default function InlineField({
  id,
  label,
  display,
  canEdit,
  type = 'select',
  options = [],
  placeholder,
  initialValue,
  onSave,
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [value, setValue] = useState(initialValue)
  const [isSaving, setIsSaving] = useState(false)
  const pencilRef = useRef(null)
  // Set when the editor closes, so focus goes back to the pencil (not to <body>).
  const returnFocus = useRef(false)

  useEffect(() => {
    if (!isEditing && returnFocus.current) {
      returnFocus.current = false
      pencilRef.current?.focus()
    }
  }, [isEditing])

  // Client-side check, shown right under the control (Save stays disabled while invalid).
  const invalid =
    type === 'number' && (value === '' || Number.isNaN(Number(value)) || Number(value) < 0 || Number(value) > 1000)
      ? 'Enter 0–1000 hours.'
      : type === 'date' && !value
        ? 'Pick a date.'
        : null

  function open() {
    setValue(initialValue)
    setIsEditing(true)
  }

  function close() {
    returnFocus.current = true
    setIsEditing(false)
  }

  async function save(event) {
    event.preventDefault()
    if (invalid) return
    setIsSaving(true)
    try {
      await onSave(value)
      close()
    } catch {
      // The toast already shows the error; keep the editor open.
    } finally {
      setIsSaving(false)
    }
  }

  const controlId = `inline-${id}`

  return (
    <div className={styles.row}>
      <dt>{isEditing ? <label htmlFor={controlId}>{label}</label> : label}</dt>
      <dd>
        {isEditing ? (
          <form className={styles.editor} onSubmit={save} onKeyDown={(e) => e.key === 'Escape' && close()}>
            {type === 'select' ? (
              <select
                id={controlId}
                className={styles.control}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                autoFocus
              >
                {placeholder !== undefined && <option value="">{placeholder}</option>}
                {options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={controlId}
                className={styles.control}
                type={type}
                min={type === 'number' ? 0 : undefined}
                step={type === 'number' ? 0.5 : undefined}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                autoFocus
              />
            )}
            <button
              type="submit"
              className={`${styles.icon} ${styles.save}`}
              disabled={isSaving || Boolean(invalid)}
              aria-label={`Save ${label}`}
            >
              <Icon name="check" size={15} strokeWidth={2.2} />
            </button>
            <button type="button" className={styles.icon} onClick={close} aria-label="Cancel">
              <Icon name="close" size={15} strokeWidth={2.2} />
            </button>
            {invalid && (
              <span className={styles.error} role="alert">
                {invalid}
              </span>
            )}
          </form>
        ) : (
          <span className={styles.value}>
            <span className={styles.display}>{display}</span>
            {canEdit && (
              <button
                ref={pencilRef}
                type="button"
                className={styles.pencil}
                onClick={open}
                aria-label={`Change ${label}`}
                title={`Change ${label}`}
              >
                <Icon name="pencil" size={13} />
              </button>
            )}
          </span>
        )}
      </dd>
    </div>
  )
}
