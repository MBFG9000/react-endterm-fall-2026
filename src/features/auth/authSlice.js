import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import * as authService from '../../services/authService'
import { loadSession } from '../session'
import { TEST_USER } from '../../utils/constants'

const initialState = {
  user: null, // { uid, email, displayName, createdAt } or null
  isChecked: false, // true after Firebase told us the first time whether someone is signed in
  isLoading: false, // a login/register/logout request is running
  error: null, // readable error message
}

// rejectWithValue lets us store a friendly message instead of the raw Firebase error.
// After success each thunk loads the session data (teams, bookmarks, preferences)
// for the FINAL user — e.g. after register the display name is already set.
export const login = createAsyncThunk('auth/login', async ({ email, password }, { dispatch, rejectWithValue }) => {
  try {
    const user = await authService.login(email, password)
    dispatch(loadSession(user))
    return user
  } catch (error) {
    return rejectWithValue(authService.getAuthErrorMessage(error))
  }
})

export const register = createAsyncThunk(
  'auth/register',
  async ({ name, email, password }, { dispatch, rejectWithValue }) => {
    try {
      const user = await authService.register(name, email, password)
      dispatch(loadSession(user))
      return user
    } catch (error) {
      return rejectWithValue(authService.getAuthErrorMessage(error))
    }
  },
)

// "I am a test user": shared demo account (see TEST_USER in utils/constants).
export const loginAsTestUser = createAsyncThunk('auth/loginAsTestUser', async (_, { dispatch, rejectWithValue }) => {
  try {
    const user = await authService.loginTestUser(TEST_USER)
    dispatch(loadSession(user))
    return user
  } catch (error) {
    return rejectWithValue(authService.getAuthErrorMessage(error))
  }
})

export const logout = createAsyncThunk('auth/logout', async (_, { dispatch, rejectWithValue }) => {
  try {
    await authService.logout()
    dispatch(loadSession(null))
  } catch (error) {
    return rejectWithValue(authService.getAuthErrorMessage(error))
  }
})

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    // Called by the onAuthStateChanged listener (see main.jsx).
    authChanged(state, action) {
      // On register, Firebase fires this before displayName is saved.
      // Keep the name we already have so the header doesn't flash an empty name.
      const next = action.payload
      if (next && state.user?.uid === next.uid && !next.displayName) {
        state.user = { ...next, displayName: state.user.displayName }
      } else {
        state.user = next
      }
      state.isChecked = true
    },
    clearAuthError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    // The auth thunks share the same pending/rejected handling.
    for (const thunk of [login, register, loginAsTestUser, logout]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.isLoading = true
          state.error = null
        })
        .addCase(thunk.rejected, (state, action) => {
          state.isLoading = false
          state.error = action.payload
        })
    }
    builder
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false
        state.user = action.payload
      })
      .addCase(loginAsTestUser.fulfilled, (state, action) => {
        state.isLoading = false
        state.user = action.payload
      })
      .addCase(register.fulfilled, (state, action) => {
        state.isLoading = false
        state.user = action.payload
      })
      .addCase(logout.fulfilled, (state) => {
        state.isLoading = false
        state.user = null
      })
  },
})

export const { authChanged, clearAuthError } = authSlice.actions
export default authSlice.reducer
