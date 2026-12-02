import styles from './Skeleton.module.css'

/** Grey placeholder blocks shown while data loads (feels faster than a spinner). */
export default function Skeleton({ height = 16, width = '100%', rounded = false }) {
  return <span className={`${styles.skeleton} ${rounded ? styles.rounded : ''}`} style={{ height, width }} />
}

/** A list of card-shaped skeletons. */
export function SkeletonList({ count = 5, height = 88 }) {
  return (
    <div className={styles.list} role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} height={height} />
      ))}
    </div>
  )
}
