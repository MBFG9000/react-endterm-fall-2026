import { Suspense } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import Spinner from '../components/Spinner/Spinner'
import styles from './ProfileLayout.module.css'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

// Shared layout for /profile/* — sub-navigation on top, the nested page below.
const TABS = [
  { to: '/profile', label: 'Overview', end: true }, // `end` so it isn't active on /profile/bookmarks
  { to: '/profile/bookmarks', label: 'Bookmarks' },
  { to: '/profile/activity', label: 'Activity' },
  { to: '/profile/settings', label: 'Settings' },
]

const tabClass = ({ isActive }) => (isActive ? `${styles.tab} ${styles.active}` : styles.tab)

export default function ProfileLayout() {
  useDocumentTitle('Profile')
  return (
    <section>
      <header className={styles.header}>
        <p className="eyebrow">Account</p>
        <h1>Profile</h1>
      </header>
      <nav aria-label="Profile" className={styles.tabs}>
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.end} className={tabClass}>
            {tab.label}
          </NavLink>
        ))}
      </nav>
      <Suspense fallback={<Spinner />}>
        <Outlet />
      </Suspense>
    </section>
  )
}
