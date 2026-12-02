import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { getInitials } from '../../utils/formatters'
import Icon from '../Icon/Icon'
import TeamSwitcher from '../TeamSwitcher/TeamSwitcher'
import OnlineIndicator from '../OnlineIndicator/OnlineIndicator'
import ThemeToggle from '../ThemeToggle/ThemeToggle'
import styles from './NavBar.module.css'

// The logo already links home, so there is no separate "Home" item.
// `members`: only for signed-in users — guests see a small lock and go to login.
const NAV_LINKS = [
  { to: '/tasks', label: 'Tasks' },
  { to: '/sprints', label: 'Sprints', members: true },
  { to: '/dashboard', label: 'Dashboard', members: true },
  { to: '/about', label: 'About' },
]

const linkClass = ({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link)
const authClass = ({ isActive }) => `${styles.authButton} ${isActive ? styles.authActive : ''}`

/** Sticky top bar shared by the main and auth layouts. Collapses into a menu on small screens. */
export default function NavBar() {
  const { user, isChecked, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  // The mobile menu remembers the path it was opened on, so it closes itself after navigating.
  const [openOn, setOpenOn] = useState(null)
  const isOpen = openOn === pathname
  const menuRef = useRef(null)
  const toggleRef = useRef(null)

  // Open mobile menu: Esc closes it, the page behind doesn't scroll, focus moves into the menu.
  useEffect(() => {
    if (!isOpen) return
    const close = (event) => {
      if (event.key === 'Escape') {
        setOpenOn(null)
        toggleRef.current?.focus()
      }
    }
    document.addEventListener('keydown', close)
    document.body.style.overflow = 'hidden'
    menuRef.current?.querySelector('a, button')?.focus()
    return () => {
      document.removeEventListener('keydown', close)
      document.body.style.overflow = ''
    }
  }, [isOpen])

  async function handleLogout() {
    try {
      await logout()
      navigate('/')
    } catch {
      // The error message is stored in Redux; nothing else to do here.
    }
  }

  const isGuest = isChecked && !user

  return (
    <>
      <header className={styles.nav}>
        <div className={styles.inner}>
          <Link to="/" className={styles.brand}>
            <Icon name="logo" size={30} strokeWidth={2} className={styles.logo} />
            <span>TeamTracker</span>
          </Link>

          {/* Shows up only when offline; outside the collapsible menu so it's visible on phones. */}
          <OnlineIndicator />

          <button
            ref={toggleRef}
            type="button"
            className={styles.toggle}
            aria-expanded={isOpen}
            aria-controls="main-menu"
            onClick={() => setOpenOn(isOpen ? null : pathname)}
          >
            <span className="visually-hidden">{isOpen ? 'Close menu' : 'Open menu'}</span>
            <Icon name={isOpen ? 'close' : 'menu'} size={22} strokeWidth={2} />
          </button>

          <nav
            id="main-menu"
            ref={menuRef}
            aria-label="Main"
            className={`${styles.menu} ${isOpen ? styles.menuOpen : ''}`}
          >
            <ul className={styles.links}>
              {NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    className={linkClass}
                    title={isGuest && link.members ? 'Log in to open' : undefined}
                  >
                    {link.label}
                    {isGuest && link.members && (
                      <>
                        <Icon name="lock" size={13} className={styles.lock} />
                        <span className="visually-hidden"> (log in required)</span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>

            <div className={styles.tools}>
              <TeamSwitcher />
              <ThemeToggle />
            </div>

            {/* Nothing until Firebase answers, so "Log in" doesn't flash for signed-in users. */}
            {isChecked && (
              <div className={styles.auth}>
                {user ? (
                  <>
                    <NavLink to="/profile" className={authClass} title={user.displayName || user.email}>
                      <span className={styles.avatar} aria-hidden="true">
                        {getInitials(user.displayName || user.email)}
                      </span>
                      Profile
                    </NavLink>
                    <button type="button" className={styles.authButton} onClick={handleLogout}>
                      Log out
                    </button>
                  </>
                ) : (
                  <>
                    <NavLink to="/login" className={authClass}>
                      Log in
                    </NavLink>
                    <NavLink to="/signup" className={authClass}>
                      Sign up
                    </NavLink>
                  </>
                )}
              </div>
            )}
          </nav>
        </div>
      </header>
      {/* Tap outside the open mobile menu closes it (and doesn't click the page behind).
        Outside <header>: its backdrop-filter would trap a position:fixed child. */}
      {isOpen && <div className={styles.backdrop} onClick={() => setOpenOn(null)} aria-hidden="true" />}
    </>
  )
}
