import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import * as teamsService from '../../services/teamsService'
import * as storage from '../../services/storageService'
import { getErrorMessage } from '../../services/firestoreUtils'
import { DEMO_TEAM_ID } from '../../utils/constants'

// Global "which team am I looking at" state + the list of my teams.
// Guests see the public teams (the Demo Workspace), read-only.

const initialState = {
  teams: [],
  // First visit: guess the public demo team, so pages can start loading right away.
  // If that guess is wrong, loadWorkspace.fulfilled switches to the first real team.
  currentTeamId: storage.getItem(storage.STORAGE_KEYS.currentTeamId) || DEMO_TEAM_ID,
  status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
  error: null,
}

export const loadWorkspace = createAsyncThunk('workspace/load', async (user, { rejectWithValue }) => {
  try {
    if (!user) return await teamsService.getPublicTeams()
    try {
      // Every signed-in user is a member of the Demo Workspace.
      await teamsService.ensureDemoMembership(user)
    } catch (error) {
      console.warn('Could not join the demo team:', error)
    }
    return await teamsService.getMyTeams(user.uid)
  } catch (error) {
    return rejectWithValue(getErrorMessage(error))
  }
})

export const createTeam = createAsyncThunk('workspace/createTeam', async (values, { getState, dispatch }) => {
  const user = getState().auth.user
  const teamId = await teamsService.createTeam(user, values)
  await dispatch(loadWorkspace(user))
  dispatch(selectTeam(teamId))
  return teamId
})

export const joinTeam = createAsyncThunk('workspace/joinTeam', async (code, { getState, dispatch }) => {
  const { auth, workspace } = getState()
  const teamId = await teamsService.joinByCode(auth.user, code, workspace.teams.map((t) => t.id))
  await dispatch(loadWorkspace(auth.user))
  dispatch(selectTeam(teamId))
  return teamId
})

const workspaceSlice = createSlice({
  name: 'workspace',
  initialState,
  reducers: {
    teamSelected(state, action) {
      state.currentTeamId = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadWorkspace.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(loadWorkspace.fulfilled, (state, action) => {
        state.status = 'ready'
        state.teams = action.payload
        // Keep the remembered team if I still have access to it, else take the first one.
        const stillThere = state.teams.some((t) => t.id === state.currentTeamId)
        if (!stillThere) state.currentTeamId = state.teams[0]?.id ?? null
      })
      .addCase(loadWorkspace.rejected, (state, action) => {
        state.status = 'error'
        state.error = action.payload || 'Could not load teams.'
      })
  },
})

const { teamSelected } = workspaceSlice.actions

/** Switch team and remember it (persisted through storageService, never directly). */
export const selectTeam = (teamId) => (dispatch) => {
  storage.setItem(storage.STORAGE_KEYS.currentTeamId, teamId)
  dispatch(teamSelected(teamId))
}

export const selectCurrentTeam = (state) =>
  state.workspace.teams.find((t) => t.id === state.workspace.currentTeamId) ?? null

export default workspaceSlice.reducer
