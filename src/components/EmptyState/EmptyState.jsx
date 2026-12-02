import Icon from '../Icon/Icon'
import styles from './EmptyState.module.css'

// Friendly box for "nothing here" situations. `icon` is an <Icon> name; `action` is optional.
// headingLevel: 1 when the empty state IS the page (404, offline), otherwise 2.
export default function EmptyState({ title, message, action, icon = 'inbox', headingLevel = 2 }) {
  const Heading = `h${headingLevel}`
  return (
    <div className={styles.box}>
      <span className={styles.icon} aria-hidden="true">
        <Icon name={icon} size={24} />
      </span>
      <Heading className={styles.title}>{title}</Heading>
      {message && <p className={styles.message}>{message}</p>}
      {action && <div className={styles.actions}>{action}</div>}
    </div>
  )
}
