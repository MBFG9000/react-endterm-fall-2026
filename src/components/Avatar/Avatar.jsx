import { getInitials } from '../../utils/formatters'
import styles from './Avatar.module.css'

// Same person → same color, every time (simple string hash).
const COLORS = ['#3b5bdb', '#d9480f', '#0c8599', '#7048e8', '#2b8a3e', '#c92a2a', '#e67700', '#5f3dc4']

function colorFor(name) {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return COLORS[Math.abs(hash) % COLORS.length]
}

/** Round avatar: picture if there is one, otherwise colored initials. */
export default function Avatar({ name = '', avatarUrl, size = 28 }) {
  const style = { width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.36)) }
  if (avatarUrl) {
    return <img className={styles.avatar} src={avatarUrl} alt="" style={style} />
  }
  const hasName = name && name !== '–' && name !== '?'
  return (
    <span
      className={`${styles.avatar} ${hasName ? '' : styles.empty}`}
      style={{ ...style, background: hasName ? colorFor(name) : undefined }}
      aria-hidden="true"
    >
      {hasName ? getInitials(name) : '?'}
    </span>
  )
}
