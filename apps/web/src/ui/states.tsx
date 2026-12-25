import type { ReactNode } from 'react'
import { errorMessage } from '../api/errors'
import { pictureOf, uiIcon, type PictureName } from '../lib/art'
import { Button } from './Button'

const Picture = ({ name }: { name: PictureName }) => (
  <img src={pictureOf(name)} alt="" className="state-picture" width={160} height={112} draggable={false} />
)

export function Skeleton({ height = 120, count = 1 }: { height?: number; count?: number }) {
  return (
    <div className="stack" role="status" data-testid="skeleton">
      <span className="sr-only">Loading</span>
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className="skeleton" style={{ height }} />
      ))}
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className="pixel panel state-box" role="alert" data-testid="error-state">
      <Picture name="lamp" />
      <p>{errorMessage(error)}</p>
      <Button tone="orange" icon={uiIcon('refresh')} onClick={onRetry} data-testid="retry" data-focus-first>
        Try again
      </Button>
    </div>
  )
}

export function EmptyState({ title, picture = 'bottle', children }: { title: string; picture?: PictureName | null; children?: ReactNode }) {
  return (
    <div className="pixel panel state-box" data-testid="empty-state">
      {picture && <Picture name={picture} />}
      <h2>{title}</h2>
      {children}
    </div>
  )
}

interface QueryLike<T> {
  data?: T
  error?: unknown
  isError: boolean
  refetch: () => unknown
}

interface QueryStateProps<T> {
  query: QueryLike<T>
  skeleton?: ReactNode
  children: (data: T) => ReactNode
}

export function QueryState<T>({ query, skeleton = <Skeleton />, children }: QueryStateProps<T>) {
  if (query.data !== undefined) return children(query.data)
  if (query.isError) return <ErrorState error={query.error} onRetry={query.refetch} />
  return skeleton
}

export function ErrorAlert({ error }: { error: unknown }) {
  if (!error) return null
  return (
    <p className="alert" role="alert">
      {errorMessage(error)}
    </p>
  )
}
