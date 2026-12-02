import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import Spinner from '../components/Spinner/Spinner'
import NavBar from '../components/NavBar/NavBar'
import ToastContainer from '../components/Toast/Toast'
import UpdatePrompt from '../components/UpdatePrompt/UpdatePrompt'
import styles from './MainLayout.module.css'

export default function MainLayout() {
  return (
    <div className={styles.page}>
      <a href="#main" className={styles.skipLink}>
        Skip to content
      </a>
      <NavBar />
      {/* "New version available" banner right under the navigation. */}
      <UpdatePrompt />

      <main id="main" className={styles.main}>
        {/* Lazy pages show this spinner while their JS chunk downloads. */}
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <p className={styles.footerNote}>
            <strong>TeamTracker</strong> · sprints, Kanban board and reports on Firebase.
          </p>
          <p className={styles.footerNote}>React end-term project · {new Date().getFullYear()}</p>
        </div>
      </footer>

      <ToastContainer />
    </div>
  )
}
