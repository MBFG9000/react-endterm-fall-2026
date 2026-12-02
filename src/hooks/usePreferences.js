import { useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { savePreference } from '../features/ui/uiSlice'

/** Theme + default page size (account for users, this browser for guests). */
export function usePreferences() {
  const dispatch = useDispatch()
  const theme = useSelector((state) => state.ui.theme)
  const pageSize = useSelector((state) => state.ui.pageSize)

  const setTheme = useCallback((value) => dispatch(savePreference({ theme: value })).unwrap(), [dispatch])
  const setPageSize = useCallback((value) => dispatch(savePreference({ pageSize: value })).unwrap(), [dispatch])

  return { theme, pageSize, setTheme, setPageSize }
}
