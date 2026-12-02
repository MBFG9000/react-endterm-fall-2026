import styles from './Select.module.css'

/**
 * options: [{ value, label }]. `placeholder` adds an empty first option (e.g. "All statuses").
 */
export default function Select({ options, placeholder, hasError = false, className = '', ...rest }) {
  return (
    <select
      className={`${styles.select} ${hasError ? styles.error : ''} ${className}`}
      aria-invalid={hasError || undefined}
      {...rest}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}
