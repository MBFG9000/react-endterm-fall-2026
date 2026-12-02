import { useCallback, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { selectCurrentTeam, selectTeam, createTeam, joinTeam } from '../features/workspace/workspaceSlice'
import { getMemberList } from '../services/teamsService'

/** Current team, my teams and what I'm allowed to do in the current team. */
export function useWorkspace() {
  const dispatch = useDispatch()
  const { teams, currentTeamId, status, error } = useSelector((state) => state.workspace)
  const currentTeam = useSelector(selectCurrentTeam)
  const user = useSelector((state) => state.auth.user)

  // useMemo: the member list is used by several selects; rebuild only when the team changes.
  const members = useMemo(() => getMemberList(currentTeam), [currentTeam])

  const myRole = (user && currentTeam?.members?.[user.uid]?.role) || null
  // Guests and non-members see the team read-only (rules enforce the same).
  const canEdit = Boolean(myRole)
  const isAdmin = myRole === 'owner' || myRole === 'admin'

  return {
    teams,
    currentTeam,
    currentTeamId,
    members,
    myRole,
    canEdit,
    isAdmin,
    isLoading: status === 'idle' || status === 'loading',
    error,
    switchTeam: useCallback((teamId) => dispatch(selectTeam(teamId)), [dispatch]),
    createTeam: useCallback((values) => dispatch(createTeam(values)).unwrap(), [dispatch]),
    joinTeam: useCallback((code) => dispatch(joinTeam(code)).unwrap(), [dispatch]),
  }
}
