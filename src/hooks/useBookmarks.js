import { useCallback, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { toggleBookmark, updateBookmarkNote, removeBookmark } from '../features/bookmarks/bookmarksSlice'
import { useToast } from './useToast'

export const NOTE_MAX_LENGTH = 200

/**
 * Bookmarks business logic for components:
 * - works the same for guests (localStorage) and signed-in users (Firestore) — the thunks decide;
 * - guest bookmarks are merged into the account on login (bookmarksSlice.loadBookmarks).
 */
export function useBookmarks() {
  const dispatch = useDispatch()
  const toast = useToast()
  const items = useSelector((state) => state.bookmarks.items)
  const isSignedIn = useSelector((state) => Boolean(state.auth.user))

  // Newest first, for the profile page.
  const list = useMemo(() => Object.values(items).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)), [items])

  const isBookmarked = useCallback((taskId) => Boolean(items[taskId]), [items])

  // useCallback: passed to memoized TaskCards — a stable function avoids re-rendering every card.
  const toggle = useCallback(
    async (task) => {
      try {
        const { bookmark } = await dispatch(toggleBookmark(task)).unwrap()
        toast.success(bookmark ? `${task.key} bookmarked` : `${task.key} removed from bookmarks`)
      } catch (error) {
        toast.error(error)
      }
    },
    [dispatch, toast],
  )

  const updateNote = useCallback(
    async (taskId, note) => {
      if (note.length > NOTE_MAX_LENGTH) {
        toast.error(`Note can be at most ${NOTE_MAX_LENGTH} characters.`)
        return false
      }
      try {
        await dispatch(updateBookmarkNote({ taskId, note: note.trim() })).unwrap()
        toast.success('Note saved')
        return true
      } catch (error) {
        toast.error(error)
        return false
      }
    },
    [dispatch, toast],
  )

  const remove = useCallback(
    async (taskId) => {
      try {
        await dispatch(removeBookmark(taskId)).unwrap()
        toast.success('Bookmark removed')
      } catch (error) {
        toast.error(error)
      }
    },
    [dispatch, toast],
  )

  return { items, list, count: list.length, isBookmarked, toggle, updateNote, remove, isSignedIn }
}
