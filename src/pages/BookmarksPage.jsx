import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import PageHeader from '../components/PageHeader/PageHeader'
import ProfileBookmarksPage from './ProfileBookmarksPage'

// Public /bookmarks: guests star tasks too (saved in this browser), so they need a place to see them.
// Signed-in users have the same list under their profile.
export default function BookmarksPage() {
  const { user, isChecked } = useAuth()
  useDocumentTitle('Bookmarks')
  if (isChecked && user) return <Navigate to="/profile/bookmarks" replace />

  return (
    <>
      <PageHeader
        eyebrow="Saved"
        title="Bookmarks"
        subtitle="Saved in this browser. When you log in, they move to your account."
      />
      <ProfileBookmarksPage />
    </>
  )
}
