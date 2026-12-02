import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import * as bookmarksService from '../../services/bookmarksService'

// Bookmarks live in Redux so a star looks the same everywhere (list, details, profile).
// Signed-in users: Firestore users/{uid}/bookmarks. Guests: localStorage via the service.

const initialState = {
  items: {}, // taskId -> Bookmark
  status: 'idle',
}

const toMap = (list) => Object.fromEntries(list.map((b) => [b.taskId, b]))

export const loadBookmarks = createAsyncThunk('bookmarks/load', async (user) => {
  if (!user) return bookmarksService.getGuestBookmarks()
  try {
    // Guest stars made before login are moved to the account, then the local copy is cleared.
    await bookmarksService.mergeGuestBookmarks(user.uid)
  } catch (error) {
    console.warn('Could not merge guest bookmarks:', error)
  }
  return bookmarksService.getBookmarks(user.uid)
})

export const toggleBookmark = createAsyncThunk('bookmarks/toggle', async (task, { getState }) => {
  const { auth, bookmarks } = getState()
  const exists = Boolean(bookmarks.items[task.id])
  const bookmark = bookmarksService.bookmarkFromTask(task)
  if (auth.user) {
    if (exists) await bookmarksService.removeBookmark(auth.user.uid, task.id)
    else await bookmarksService.saveBookmark(auth.user.uid, bookmark)
  } else {
    const next = { ...bookmarks.items }
    if (exists) delete next[task.id]
    else next[task.id] = bookmark
    bookmarksService.saveGuestBookmarks(Object.values(next))
  }
  return { taskId: task.id, bookmark: exists ? null : bookmark }
})

export const updateBookmarkNote = createAsyncThunk(
  'bookmarks/updateNote',
  async ({ taskId, note }, { getState }) => {
    const { auth, bookmarks } = getState()
    const updated = { ...bookmarks.items[taskId], note, updatedAt: Date.now() }
    if (auth.user) await bookmarksService.updateBookmarkNote(auth.user.uid, taskId, note)
    else bookmarksService.saveGuestBookmarks(Object.values({ ...bookmarks.items, [taskId]: updated }))
    return updated
  },
)

export const removeBookmark = createAsyncThunk('bookmarks/remove', async (taskId, { getState }) => {
  const { auth, bookmarks } = getState()
  if (auth.user) await bookmarksService.removeBookmark(auth.user.uid, taskId)
  else {
    const next = { ...bookmarks.items }
    delete next[taskId]
    bookmarksService.saveGuestBookmarks(Object.values(next))
  }
  return taskId
})

const bookmarksSlice = createSlice({
  name: 'bookmarks',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadBookmarks.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(loadBookmarks.fulfilled, (state, action) => {
        state.status = 'ready'
        state.items = toMap(action.payload)
      })
      .addCase(loadBookmarks.rejected, (state) => {
        state.status = 'error'
      })
      .addCase(toggleBookmark.fulfilled, (state, action) => {
        const { taskId, bookmark } = action.payload
        if (bookmark) state.items[taskId] = bookmark
        else delete state.items[taskId]
      })
      .addCase(updateBookmarkNote.fulfilled, (state, action) => {
        state.items[action.payload.taskId] = action.payload
      })
      .addCase(removeBookmark.fulfilled, (state, action) => {
        delete state.items[action.payload]
      })
  },
})

export default bookmarksSlice.reducer
