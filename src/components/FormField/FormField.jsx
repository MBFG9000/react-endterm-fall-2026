import Input from '../Input/Input'
import styles from './FormField.module.css'

/**
 * Label + control + error message, wired together for accessibility:
 * - <label htmlFor> points to the control id
 * - aria-describedby points the control to its error/hint text
 * - aria-live="polite" makes screen readers announce new errors
 *
 * Without children it renders an <Input>. With a render function as children,
 * you get the accessibility props to put on your own control:
 *   <FormField id="status" label="Status" error={e}>{(props) => <Select {...props} />}</FormField>
 */
export default function FormField({ id, label, error, hint, children, className = '', ...inputProps }) {
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined
  const controlProps = { id, hasError: Boolean(error), 'aria-describedby': describedBy }

  return (
    <div className={`${styles.field} ${className}`}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {typeof children === 'function' ? children(controlProps) : <Input {...controlProps} {...inputProps} />}
      {hint && !error && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      <p id={errorId} className={styles.error} aria-live="polite">
        {error ? `⚠ ${error}` : ''}
      </p>
    </div>
  )
}
