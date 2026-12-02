import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import Spinner from '../Spinner/Spinner'

// Wraps routes that need a signed-in user.
// This only hides pages in the UI — real security is in Firestore rules.
export default function ProtectedRoute() {
  const { isAuthenticated, isChecked } = useAuth()
  const location = useLocation()

  // Firebase hasn't answered yet — show a spinner, not the login page (no flash).
  if (!isChecked) return <Spinner label="Checking your session…" />

  if (!isAuthenticated) {
    // Remember where the user wanted to go, so login can send them back.
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}
