import { useDocumentTitle } from '../hooks/useDocumentTitle'
// Loaded lazily (see app/router.jsx) — its code is a separate JS file.
export default function AboutPage() {
  useDocumentTitle('About')
  return (
    <article style={{ maxWidth: 720 }}>
      <p className="eyebrow">Project</p>
      <h1>About</h1>
      <p>
        TeamTracker is a React end-term project: a task tracker where teams plan work in sprints, move tasks on a
        Kanban board, log time, and get a report when a sprint ends.
      </p>
      <h2>Built with</h2>
      <ul>
        <li>React + Vite, React Router</li>
        <li>Redux Toolkit for global state</li>
        <li>Firebase Authentication and Cloud Firestore</li>
        <li>@dnd-kit for drag and drop</li>
        <li>vite-plugin-pwa for offline support</li>
      </ul>
      <h2>Demo</h2>
      <p>
        Guests can browse the public Demo Workspace read-only. Create an account to join it and try everything.
      </p>
    </article>
  )
}
