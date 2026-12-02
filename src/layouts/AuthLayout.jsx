import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import Spinner from '../components/Spinner/Spinner'
import NavBar from '../components/NavBar/NavBar'
import Icon from '../components/Icon/Icon'
import ToastContainer from '../components/Toast/Toast'
import styles from './AuthLayout.module.css'

// /login and /signup: the usual top bar + one centered card.
export default function AuthLayout() {
  const { isAuthenticated, isChecked } = useAuth()
  const location = useLocation()

  if (!isChecked) return <Spinner label="Checking your session…" />

  // Already signed in (or just signed in): go to the page the user wanted, or home.
  if (isAuthenticated) {
    const from = location.state?.from?.pathname || '/'
    return <Navigate to={from} replace />
  }

  const isSignup = location.pathname.startsWith('/signup')

  return (
    <div className={styles.page}>
      <NavBar />
      <main id="main" className={styles.main}>
        <div className={styles.card}>
          <span className={styles.icon} aria-hidden="true">
            <Icon name={isSignup ? 'user' : 'lock'} size={22} />
          </span>
          <Outlet />
        </div>
      </main>
      <ToastContainer />
    </div>
  )
}
