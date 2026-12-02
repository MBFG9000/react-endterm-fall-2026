import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import EmptyState from '../components/EmptyState/EmptyState'
import Button from '../components/Button/Button'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

// In-app offline page: pages redirect here (ErrorMessage) when the data they need
// was never cached. state.from remembers where the user was going.
export default function OfflinePage() {
  useDocumentTitle('Offline')
  const isOnline = useOnlineStatus()
  const navigate = useNavigate()
  const from = useLocation().state?.from

  return (
    <EmptyState
      icon="offline"
      headingLevel={1}
      title={isOnline ? 'You are back online' : 'You are offline'}
      message={
        isOnline
          ? 'The connection is back. You can open the page again.'
          : "This page's data hasn't been saved on this device yet. Pages you opened before still work offline."
      }
      action={
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
          {from && (
            <Button onClick={() => navigate(from, { replace: true })} disabled={!isOnline}>
              Try again
            </Button>
          )}
          <Link to="/">Back to home</Link>
        </div>
      }
    />
  )
}
