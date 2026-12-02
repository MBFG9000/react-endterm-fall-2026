import { useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { login, register, loginAsTestUser, logout, clearAuthError } from '../features/auth/authSlice'

// One place for components to read auth state and call auth actions,
// so pages don't need to know about Redux dispatch/selectors.
export function useAuth() {
  const dispatch = useDispatch()
  const { user, isChecked, isLoading, error } = useSelector((state) => state.auth)

  // .unwrap() makes the promise reject on failure, so a page can
  // navigate only after a successful login.
  const doLogin = useCallback((email, password) => dispatch(login({ email, password })).unwrap(), [dispatch])
  const doRegister = useCallback(
    (name, email, password) => dispatch(register({ name, email, password })).unwrap(),
    [dispatch],
  )
  const doTestLogin = useCallback(() => dispatch(loginAsTestUser()).unwrap(), [dispatch])
  const doLogout = useCallback(() => dispatch(logout()).unwrap(), [dispatch])
  const clearError = useCallback(() => dispatch(clearAuthError()), [dispatch])

  return {
    user,
    isAuthenticated: Boolean(user),
    isChecked,
    isLoading,
    error,
    login: doLogin,
    register: doRegister,
    loginAsTestUser: doTestLogin,
    logout: doLogout,
    clearError,
  }
}
