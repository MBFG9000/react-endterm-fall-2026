import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useBookmarks, NOTE_MAX_LENGTH } from '../hooks/useBookmarks'
import Card from '../components/Card/Card'
import Button from '../components/Button/Button'
import TextArea from '../components/TextArea/TextArea'
import EmptyState from '../components/EmptyState/EmptyState'
import { formatDate } from '../utils/formatters'
import styles from './ProfilePages.module.css'

// /profile/bookmarks: starred tasks with a private note (view, edit note, remove).
export default function ProfileBookmarksPage() {
  const { list, updateNote, remove } = useBookmarks()

  if (list.length === 0) {
    return (
      <EmptyState
        icon="star"
        title="No bookmarks yet"
        message="Star tasks in the list or on the task page to keep them here with a private note."
        action={<Link to="/tasks">Browse tasks</Link>}
      />
    )
  }

  return (
    <ul className={styles.bookmarkList}>
      {list.map((bookmark) => (
        <BookmarkItem key={bookmark.taskId} bookmark={bookmark} onSave={updateNote} onRemove={remove} />
      ))}
    </ul>
  )
}

function BookmarkItem({ bookmark, onSave, onRemove }) {
  const [isEditing, setIsEditing] = useState(false)
  const [note, setNote] = useState(bookmark.note || '')
  const [isSaving, setIsSaving] = useState(false)
  const noteId = `note-${bookmark.taskId}`

  async function handleSave(event) {
    event.preventDefault()
    setIsSaving(true)
    const ok = await onSave(bookmark.taskId, note)
    setIsSaving(false)
    if (ok) setIsEditing(false)
  }

  return (
    <Card as="li" className={styles.bookmark}>
      <div className={styles.bookmarkHead}>
        <Link to={`/tasks/${bookmark.taskId}`} className={styles.bookmarkTitle}>
          <span className={styles.key}>{bookmark.taskKey}</span> {bookmark.taskTitle}
        </Link>
        <span className={styles.muted}>saved {formatDate(bookmark.createdAt)}</span>
      </div>

      {isEditing ? (
        <form onSubmit={handleSave}>
          <label htmlFor={noteId} className={styles.smallLabel}>
            Private note ({note.length}/{NOTE_MAX_LENGTH})
          </label>
          <TextArea id={noteId} rows={2} maxLength={NOTE_MAX_LENGTH} value={note} onChange={(e) => setNote(e.target.value)} />
          <div className={styles.rowActions}>
            <Button variant="secondary" onClick={() => { setNote(bookmark.note || ''); setIsEditing(false) }}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Save note
            </Button>
          </div>
        </form>
      ) : (
        <>
          <p className={bookmark.note ? styles.note : styles.muted}>{bookmark.note || 'No note.'}</p>
          <div className={styles.rowActions}>
            <Button variant="ghost" onClick={() => setIsEditing(true)}>
              {bookmark.note ? 'Edit note' : 'Add note'}
            </Button>
            <Button variant="ghost" onClick={() => onRemove(bookmark.taskId)}>
              Remove
            </Button>
          </div>
        </>
      )}
    </Card>
  )
}
