import { useMemo } from 'react'
import { useDispatch } from 'react-redux'
import { showToast } from '../features/ui/uiSlice'
import { getErrorMessage } from '../services/firestoreUtils'

/** toast.success('Saved'), toast.error(error), toast.info('...') */
export function useToast() {
  const dispatch = useDispatch()
  return useMemo(
    () => ({
      success: (message) => dispatch(showToast(message, 'success')),
      info: (message) => dispatch(showToast(message, 'info')),
      error: (errorOrMessage) =>
        dispatch(
          showToast(typeof errorOrMessage === 'string' ? errorOrMessage : getErrorMessage(errorOrMessage), 'error'),
        ),
    }),
    [dispatch],
  )
}
