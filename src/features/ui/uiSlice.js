import { createSlice, createAsyncThunk, nanoid } from '@reduxjs/toolkit'
import * as storage from '../../services/storageService'
import * as usersService from '../../services/usersService'
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '../../utils/constants'

// Theme, default page size and toast messages.
// Preferences: signed-in -> users/{uid}.preferences; guests -> localStorage (storageService).
// The browser ALWAYS keeps a copy of the last used preferences (also for signed-in users),
// so a reload starts with the right theme instead of flashing the other one first.

function systemTheme() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function readGuestPreferences() {
  const prefs = storage.getItem(storage.STORAGE_KEYS.guestPreferences, {}) || {}
  return {
    // Nothing saved yet → follow the OS / browser setting.
    theme: prefs.theme === 'dark' || prefs.theme === 'light' ? prefs.theme : systemTheme(),
    pageSize: PAGE_SIZES.includes(prefs.pageSize) ? prefs.pageSize : DEFAULT_PAGE_SIZE,
  }
}

function rememberLocally(prefs) {
  storage.setItem(storage.STORAGE_KEYS.guestPreferences, { theme: prefs.theme, pageSize: prefs.pageSize })
}

const initialState = {
  ...readGuestPreferences(),
  // +1 on every change by the user. A slower loadPreferences that started earlier
  // must not overwrite a theme the user has just picked.
  prefsVersion: 0,
  toasts: [], // { id, type: 'success'|'error'|'info', message }
}

export const loadPreferences = createAsyncThunk('ui/loadPreferences', async (user, { getState }) => {
  const version = getState().ui.prefsVersion
  if (!user) return { ...readGuestPreferences(), version }
  try {
    const profile = await usersService.getUserProfile(user.uid)
    const prefs = { ...readGuestPreferences(), ...(profile?.preferences ?? {}) }
    // The theme on screen is this browser's choice — signing in must not flip it
    // (e.g. a shared test account would bring the last visitor's theme).
    // The account's theme is used only in a browser that has no saved choice yet.
    const saved = storage.getItem(storage.STORAGE_KEYS.guestPreferences, {}) || {}
    if (saved.theme === 'dark' || saved.theme === 'light') prefs.theme = saved.theme
    if (getState().ui.prefsVersion === version) rememberLocally(prefs)
    return { ...prefs, version }
  } catch {
    return { ...readGuestPreferences(), version }
  }
})

// Saves one preference where it belongs (account or this browser).
export const savePreference = createAsyncThunk('ui/savePreference', async (change, { getState }) => {
  const { auth, ui } = getState()
  // `ui` already contains the change (the pending reducer ran first). Keep it in this browser…
  rememberLocally(ui)
  // …and in the account, so other devices get it too.
  if (auth.user) await usersService.savePreferences(auth.user.uid, change)
  return change
})

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toastAdded: {
      reducer(state, action) {
        state.toasts.push(action.payload)
      },
      // prepare() builds the payload, so components just call showToast('Saved', 'success').
      prepare(message, type = 'info') {
        return { payload: { id: nanoid(), message, type } }
      },
    },
    toastRemoved(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadPreferences.fulfilled, (state, action) => {
        // The user changed something while this was loading — their choice wins.
        if (action.payload.version !== state.prefsVersion) return
        const { theme, pageSize } = action.payload
        if (theme === 'dark' || theme === 'light') state.theme = theme
        if (PAGE_SIZES.includes(pageSize)) state.pageSize = pageSize
      })
      // Update the UI immediately (optimistic); saving happens in the background.
      .addCase(savePreference.pending, (state, action) => {
        Object.assign(state, action.meta.arg)
        state.prefsVersion += 1
      })
  },
})

export const { toastAdded: showToast, toastRemoved: removeToast } = uiSlice.actions
export default uiSlice.reducer
