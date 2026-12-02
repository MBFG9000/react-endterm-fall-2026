import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import styles from './HomePage.module.css'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import TestUserButton from '../components/TestUserButton/TestUserButton'

const SECTIONS = [
  { to: '/tasks', title: 'Task list', text: 'Search, five filters, sorting and pages — all answered by the database.' },
  { to: '/sprints', title: 'Sprints', text: 'Pull tasks from the backlog while a capacity meter keeps you honest.' },
  { to: '/dashboard', title: 'Dashboard', text: 'Open work, overdue tasks, workload per person and sprint progress.' },
  { to: '/about', title: 'About the project', text: 'How the app is built: React, Redux Toolkit, Firestore and a PWA.' },
]

// Decorative mini board for the hero (pure CSS, hidden from screen readers).
const PREVIEW = [
  { title: 'To Do', tone: 'todo', cards: [['WEB-48', 'Signup validation', 'w70'], ['WEB-51', 'Invite codes', 'w45']] },
  { title: 'In Progress', tone: 'progress', cards: [['WEB-42', 'Kanban drag & drop', 'w60', true]] },
  { title: 'Done', tone: 'done', cards: [['WEB-37', 'Task search', 'w100'], ['WEB-33', 'Dark theme', 'w100']] },
]

export default function HomePage() {
  useDocumentTitle(null)
  const { isAuthenticated } = useAuth()

  return (
    <>
      <section className={styles.hero}>
        <div>
          <p className="eyebrow">Sprints · Kanban · Reports</p>
          <h1 className={styles.title}>Plan the sprint, ship the work.</h1>
          <p className={styles.lead}>
            TeamTracker is a small, fast task tracker for teams: plan sprints, move tasks on a board, log time and get
            a report when the sprint ends.
          </p>
          <div className={styles.actions}>
            <Link to="/tasks" className={styles.primary}>
              Explore the demo
            </Link>
            <Link to={isAuthenticated ? '/sprints' : '/signup'} className={styles.secondary}>
              {isAuthenticated ? 'Open sprints' : 'Create free account'}
            </Link>
          </div>
          {!isAuthenticated && <TestUserButton redirectTo="/sprints" className={styles.testUser} />}
          <p className={styles.note}>No setup needed — browse as a guest, or use the test account to try everything.</p>
        </div>

        <div className={styles.preview} aria-hidden="true">
          <span className={styles.stars} />
          <p className={styles.previewTitle}>Sprint 2 — Board &amp; Search</p>
          <div className={styles.board}>
            {PREVIEW.map((column) => (
              <div key={column.title} className={styles.column}>
                <p className={styles.columnTitle}>
                  <span className={`${styles.dot} ${styles[column.tone]}`} />
                  {column.title}
                  <span className={styles.columnCount}>{column.cards.length}</span>
                </p>
                {column.cards.map(([key, title, width, dragging]) => (
                  <div key={key} className={`${styles.miniCard} ${dragging ? styles.dragging : ''}`}>
                    <span className={styles.miniKey}>{key}</span>
                    <span className={styles.miniTitle}>{title}</span>
                    <span className={styles.miniBar}>
                      <span className={styles[width]} />
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="explore-title">
        <h2 id="explore-title" className={styles.sectionTitle}>
          Explore
        </h2>
        <ul className={styles.cards}>
          {SECTIONS.map((section) => (
            <li key={section.to}>
              <Link to={section.to} className={styles.card}>
                <span className={styles.cardTitle}>{section.title}</span>
                <span className={styles.cardText}>{section.text}</span>
                <span className={styles.arrow} aria-hidden="true">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
