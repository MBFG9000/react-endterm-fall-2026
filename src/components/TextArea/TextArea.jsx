import inputStyles from '../Input/Input.module.css'
import styles from './TextArea.module.css'

// Multi-line version of Input (same look).
export default function TextArea({ hasError = false, className = '', rows = 4, ...rest }) {
  return (
    <textarea
      rows={rows}
      className={`${inputStyles.input} ${styles.textarea} ${hasError ? inputStyles.error : ''} ${className}`}
      aria-invalid={hasError || undefined}
      {...rest}
    />
  )
}
