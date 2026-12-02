import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { removeToast } from '../../features/ui/uiSlice'
import Icon from '../Icon/Icon'
import styles from './Toast.module.css'

const ICONS = { success: 'check', error: 'alert', info: 'info' }
const DURATION_MS = 4000

function Toast({ toast }) {
  const dispatch = useDispatch()

  // Each toast removes itself after a few seconds.
  // Depends only on the id, so new toasts don't restart older timers.
  useEffect(() => {
    const timer = setTimeout(() => dispatch(removeToast(toast.id)), DURATION_MS)
    return () => clearTimeout(timer)
  }, [toast.id, dispatch])

  return (
    <div className={`${styles.toast} ${styles[toast.type]}`} role={toast.type === 'error' ? 'alert' : 'status'}>
      <Icon name={ICONS[toast.type] ?? 'info'} size={18} className={styles.icon} />
      <span className={styles.message}>{toast.message}</span>
      <button type="button" className={styles.close} onClick={() => dispatch(removeToast(toast.id))} aria-label="Dismiss">
        <Icon name="close" size={16} />
      </button>
    </div>
  )
}

/** Renders all toasts from Redux (uiSlice) at the bottom of the screen. */
export default function ToastContainer() {
  const toasts = useSelector((state) => state.ui.toasts)
  return (
    <div className={styles.container}>
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} />
      ))}
    </div>
  )
}
