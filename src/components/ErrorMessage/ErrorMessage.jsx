import { Navigate, useLocation } from 'react-router-dom'
import { getErrorMessage, isOfflineError } from '../../services/firestoreUtils'
import Button from '../Button/Button'
import Icon from '../Icon/Icon'
import styles from './ErrorMessage.module.css'

/**
 * Error box with a Retry button.
 * If the data is simply not available offline, we go to the in-app /offline page instead.
 */
export default function ErrorMessage({ error, onRetry, title = 'Could not load data' }) {
  const location = useLocation()
  if (isOfflineError(error)) {
    return <Navigate to="/offline" replace state={{ from: location.pathname + location.search }} />
  }
  return (
    <div className={styles.box} role="alert">
      <Icon name="alert" size={20} className={styles.icon} />
      <div className={styles.body}>
        <strong>{title}</strong>
        <p className={styles.text}>{getErrorMessage(error)}</p>
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  )
}
