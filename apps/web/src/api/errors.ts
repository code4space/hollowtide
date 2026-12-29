import type { ApiError } from '@hollowtide/contracts'

interface MaybeFetchError {
  status?: number | string
  data?: unknown
}

function apiErrorOf(error: unknown): ApiError['error'] | undefined {
  const data = (error as MaybeFetchError | undefined)?.data
  return (data as Partial<ApiError> | undefined)?.error
}

export function errorMessage(error: unknown): string {
  const message = apiErrorOf(error)?.message
  if (message) return message
  const status = (error as MaybeFetchError | undefined)?.status
  if (status === 'FETCH_ERROR' || status === 'TIMEOUT_ERROR') return 'Cannot reach the server. Check your connection.'
  return 'Something went wrong. Please try again.'
}

export const fieldErrors = (error: unknown): Record<string, string> => apiErrorOf(error)?.fields ?? {}

export const codeOf = (error: unknown) => apiErrorOf(error)?.code
export const statusOf = (error: unknown) => (error as MaybeFetchError | undefined)?.status
export const isConflict = (error: unknown) => statusOf(error) === 409
// No answer at all, or none that makes sense
export const isUnreached = (error: unknown) => {
  const status = statusOf(error)
  return typeof status === 'string' || (typeof status === 'number' && status >= 500)
}
