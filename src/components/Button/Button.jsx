import styles from './Button.module.css'

/**
 * variant: 'primary' (filled green) | 'secondary' (green outline) | 'ghost' (text only)
 */
export default function Button({ variant = 'primary', type = 'button', isLoading = false, disabled, children, className = '', ...rest }) {
  return (
    <button
      type={type}
      className={`${styles.button} ${styles[variant]} ${className}`}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      {...rest}
    >
      {isLoading ? 'Please wait…' : children}
    </button>
  )
}
