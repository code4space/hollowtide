import { isRejectedWithValue, type Middleware } from '@reduxjs/toolkit'
import type { ApiError } from '@hollowtide/contracts'
import { api } from '../../api/endpoints'

const isLocked = (payload: unknown) => (payload as { data?: Partial<ApiError> } | undefined)?.data?.error?.code === 'feature_locked'

// The server knows better which doors are open
export const hearLocks: Middleware = ({ dispatch }) => (next) => (action) => {
  const result = next(action)
  if (isRejectedWithValue(action) && isLocked(action.payload)) dispatch(api.util.invalidateTags(['Player', 'Guide']))
  return result
}
