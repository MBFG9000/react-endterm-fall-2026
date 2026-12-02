import { Link } from 'react-router-dom'
import EmptyState from '../components/EmptyState/EmptyState'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

// Shown for any URL that doesn't match a route (path="*").
export default function NotFoundPage() {
  useDocumentTitle('Page not found')
  return (
    <EmptyState
      icon="search"
      headingLevel={1}
      title="Page not found"
      message="The page you are looking for doesn't exist or was moved."
      action={
        <>
          <Link to="/tasks">Go to tasks</Link>
          <Link to="/">Back to home</Link>
        </>
      }
    />
  )
}
