import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { passwordChecks, validateSignup } from '../utils/validators'
import FormField from '../components/FormField/FormField'
import Button from '../components/Button/Button'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { pageNameFor } from '../utils/pageNames'
import styles from './AuthPage.module.css'
import TestUserButton from '../components/TestUserButton/TestUserButton'

const EMPTY_FORM = { name: '', email: '', password: '', confirmPassword: '' }

export default function SignupPage() {
  const { register, isLoading, error, clearError } = useAuth()
  const location = useLocation()
  useDocumentTitle('Sign up')
  // Sent here from a members-only page? Say which one and that we'll come back to it.
  const redirectedFrom = location.state?.from?.pathname
  const [values, setValues] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  // Show errors live only after the first submit attempt — less noisy while typing.
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    clearError()
  }, [clearError])

  function handleChange(event) {
    const { name, value } = event.target
    const nextValues = { ...values, [name]: value }
    setValues(nextValues)
    if (submitted) setErrors(validateSignup(nextValues))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitted(true)
    const formErrors = validateSignup(values)
    setErrors(formErrors)
    const firstError = Object.keys(formErrors)[0]
    if (firstError) {
      document.getElementById(firstError)?.focus()
      return
    }
    try {
      await register(values.name.trim(), values.email.trim(), values.password)
      // AuthLayout redirects once the user is in Redux.
    } catch {
      // Shown from Redux `error`.
    }
  }

  return (
    <>
      <h1>Create account</h1>
      {redirectedFrom && (
        <p className={styles.notice} role="status">
          Sign up to open {pageNameFor(redirectedFrom)}. You will be taken back there right after.
        </p>
      )}
      <p className={styles.lead}>Free, takes a minute. You will join the Demo Workspace right away.</p>
      <form onSubmit={handleSubmit} noValidate>
        <FormField
          id="name"
          name="name"
          label="Name"
          autoComplete="name"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
        />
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
          autoComplete="new-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />
        {/* All rules at once, ticked live — not one error after another. */}
        <ul id="password-rules" className={styles.rules} aria-label="Password rules">
          {passwordChecks(values.password).map((rule) => (
            <li key={rule.label} className={rule.ok ? styles.ruleOk : ''}>
              <span aria-hidden="true">{rule.ok ? '✓' : '•'}</span> {rule.label}
              <span className="visually-hidden">{rule.ok ? ' (done)' : ' (missing)'}</span>
            </li>
          ))}
        </ul>
        <FormField
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          label="Repeat password"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
        />
        {error && (
          <p className={styles.serverError} role="alert">
            {error}
          </p>
        )}
        <Button type="submit" isLoading={isLoading} className={styles.submit}>
          Sign up
        </Button>
      </form>
      <p className={styles.or}>
        <span>or</span>
      </p>
      <TestUserButton />
      <p className={styles.switch}>
        <span>Already have an account?</span>
        <Link to="/login" state={location.state}>
          Log in →
        </Link>
      </p>
    </>
  )
}
