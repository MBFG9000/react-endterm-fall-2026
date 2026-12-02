import { useState } from 'react'
import Icon from '../Icon/Icon'
import styles from './Input.module.css'

// Thin wrapper so all inputs look the same. `hasError` sets aria-invalid for screen readers.
// Password inputs get a "show / hide" eye button, so people can check what they typed.
export default function Input({ hasError = false, className = '', type, ...rest }) {
  const [isVisible, setIsVisible] = useState(false)
  const input = (
    <input
      className={`${styles.input} ${hasError ? styles.error : ''} ${type === 'password' ? styles.withToggle : ''} ${className}`}
      aria-invalid={hasError || undefined}
      type={type === 'password' && isVisible ? 'text' : type}
      {...rest}
    />
  )
  if (type !== 'password') return input

  return (
    <span className={styles.wrapper}>
      {input}
      <button
        type="button"
        className={styles.toggle}
        onClick={() => setIsVisible((v) => !v)}
        aria-label={isVisible ? 'Hide password' : 'Show password'}
        aria-pressed={isVisible}
        title={isVisible ? 'Hide password' : 'Show password'}
      >
        <Icon name={isVisible ? 'eyeOff' : 'eye'} size={18} />
      </button>
    </span>
  )
}
