import { configureStore } from '@reduxjs/toolkit'
import authReducer from '../features/auth/authSlice'
import workspaceReducer from '../features/workspace/workspaceSlice'
import bookmarksReducer from '../features/bookmarks/bookmarksSlice'
import uiReducer from '../features/ui/uiSlice'

// Global state ONLY (shared by many pages). Page data (task lists, details, stats)
// is NOT copied here — it's loaded with useFetch + the service cache.
export const store = configureStore({
  reducer: {
    auth: authReducer,
    workspace: workspaceReducer,
    bookmarks: bookmarksReducer,
    ui: uiReducer,
  },
})
