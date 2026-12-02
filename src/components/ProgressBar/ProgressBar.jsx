import styles from './ProgressBar.module.css'

/**
 * value / max as a bar. Over 100% is shown striped (e.g. spent > estimate, sprint over capacity).
 */
export default function ProgressBar({ value, max, label }) {
  const ratio = max > 0 ? value / max : 0
  const width = Math.min(ratio, 1) * 100
  const isOver = ratio > 1
  return (
    <div className={styles.wrapper}>
      <div
        className={styles.track}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
      >
        <div className={`${styles.fill} ${isOver ? styles.over : ''}`} style={{ width: `${width}%` }} />
      </div>
      <span className={styles.text}>{Math.round(ratio * 100)}%</span>
    </div>
  )
}
