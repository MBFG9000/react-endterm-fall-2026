import { loadWorkspace } from './workspace/workspaceSlice'
import { loadBookmarks } from './bookmarks/bookmarksSlice'
import { loadPreferences } from './ui/uiSlice'

/**
 * Loads everything that depends on WHO is signed in (or the guest):
 * teams, bookmarks (+ merge of guest bookmarks), preferences.
 * Called on page load (session restore) and after login/register/logout.
 */
export const loadSession = (user) => (dispatch) =>
  Promise.all([dispatch(loadWorkspace(user)), dispatch(loadBookmarks(user)), dispatch(loadPreferences(user))])
