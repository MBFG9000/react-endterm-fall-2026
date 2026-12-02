import { Link, useRouteError } from 'react-router-dom'
import styles from './ErrorBoundary.module.css'

// Used as `errorElement` in the router: React Router catches any error thrown
// while rendering a route (or loading a lazy page) and shows this instead of a white screen.
export default function ErrorBoundary() {
  const error = useRouteError()
  console.error(error)

  return (
    <main className={styles.wrapper}>
      <h1>Something went wrong</h1>
      <p>Sorry, this page crashed. Try reloading, or go back to the home page.</p>
      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={() => window.location.reload()}>
          Reload
        </button>
        <Link to="/">Go home</Link>
      </div>
    </main>
  )
}
