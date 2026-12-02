import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { validateLogin } from '../utils/validators'
import FormField from '../components/FormField/FormField'
import Button from '../components/Button/Button'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { pageNameFor } from '../utils/pageNames'
import styles from './AuthPage.module.css'
import TestUserButton from '../components/TestUserButton/TestUserButton'

export default function LoginPage() {
  const { login, isLoading, error, clearError } = useAuth()
  const location = useLocation()
  useDocumentTitle('Log in')
  // Sent here from a members-only page? Say which one and that we'll come back to it.
  const redirectedFrom = location.state?.from?.pathname
  const [values, setValues] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  // After the first submit, errors update live so a fixed field stops showing its error.
  const [submitted, setSubmitted] = useState(false)

  // Don't show an old error from the signup page.
  useEffect(() => {
    clearError()
  }, [clearError])

  function handleChange(event) {
    const { name, value } = event.target
    const nextValues = { ...values, [name]: value }
    setValues(nextValues)
    if (submitted) setErrors(validateLogin(nextValues))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitted(true)
    const formErrors = validateLogin(values)
    setErrors(formErrors)
    const firstError = Object.keys(formErrors)[0]
    if (firstError) {
      document.getElementById(firstError)?.focus()
      return
    }
    try {
      await login(values.email.trim(), values.password)
      // No navigate() here: AuthLayout sees the user and redirects to the page they wanted.
    } catch {
      // Error message is already in Redux (`error`) and shown below.
    }
  }

  return (
    <>
      <h1>Log in</h1>
      {redirectedFrom && (
        <p className={styles.notice} role="status">
          Log in to open {pageNameFor(redirectedFrom)}. You will be taken back there right after.
        </p>
      )}
      <p className={styles.lead}>Welcome back. Log in to plan sprints and move tasks on the board.</p>
      <form onSubmit={handleSubmit} noValidate>
        <FormField
          id="email"
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
        />
        <FormField
          id="password"
          name="password"
          type="password"
          label="Password"
          autoComplete="current-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />
        {error && (
          <p className={styles.serverError} role="alert">
            {error}
          </p>
        )}
        <Button type="submit" isLoading={isLoading} className={styles.submit}>
          Log in
        </Button>
      </form>
      <p className={styles.or}>
        <span>or</span>
      </p>
      <TestUserButton />
      <p className={styles.switch}>
        <span>No account yet?</span>
        {/* Pass state along so "return to the page you wanted" still works after signup. */}
        <Link to="/signup" state={location.state}>
          Create one →
        </Link>
      </p>
    </>
  )
}
