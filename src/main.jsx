import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { RouterProvider } from 'react-router-dom'

import { store } from './app/store'
import { router } from './app/router'
import { subscribeToAuthChanges } from './services/authService'
import { authChanged } from './features/auth/authSlice'
import { loadSession } from './features/session'
import './styles/globals.css'

// Keep Redux in sync with Firebase: runs once on page load (restores the session)
// and again on every login/logout. Lives outside React so it is set up exactly once.
subscribeToAuthChanges((user) => {
  // If a login/register/logout request is running, that thunk loads the session itself
  // when it finishes (so we don't load twice or with a half-created user).
  const requestRunning = store.getState().auth.isLoading
  store.dispatch(authChanged(user))
  if (!requestRunning) store.dispatch(loadSession(user))
})

// Apply the theme to <html data-theme="..."> whenever it changes in Redux.
let appliedTheme = null
function applyTheme() {
  const { theme } = store.getState().ui
  if (theme !== appliedTheme) {
    appliedTheme = theme
    document.documentElement.dataset.theme = theme
  }
}
applyTheme()
store.subscribe(applyTheme)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  </StrictMode>,
)
