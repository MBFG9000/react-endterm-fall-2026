import { Link } from 'react-router-dom'
import styles from './BarList.module.css'

/**
 * Simple horizontal bar chart (one series, one hue), built with HTML/CSS.
 * Each row is a link: clicking a bar opens /tasks filtered by that value.
 * Values are written as text next to the bar, so the chart is also a readable table.
 *
 * rows: [{ key, label, value, to, detail? }]
 */
export default function BarList({ title, rows, unit = 'tasks' }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <figure className={styles.figure}>
      <figcaption className={styles.title}>{title}</figcaption>
      {rows.length === 0 ? (
        <p className={styles.empty}>No data.</p>
      ) : (
        <ul className={styles.list}>
          {rows.map((row) => (
            <li key={row.key}>
              <Link
                to={row.to}
                className={styles.row}
                title={`${row.label}: ${row.value} ${unit}${row.detail ? ` · ${row.detail}` : ''} — click to open`}
              >
                <span className={styles.label}>{row.label}</span>
                <span className={styles.track} aria-hidden="true">
                  <span className={styles.bar} style={{ width: `${(row.value / max) * 100}%` }} />
                </span>
                <span className={styles.value}>
                  {row.value}
                  {row.detail && <span className={styles.detail}> · {row.detail}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </figure>
  )
}
