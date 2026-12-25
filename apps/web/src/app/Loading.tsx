import { Adrift } from './Adrift'

export function Loading() {
  return (
    <Adrift>
      <div className="waiting-words" role="status">
        <img src="/icons/logo-small.png" alt="" width={160} height={48} draggable={false} />
        <p className="pill">Waiting on the tide...</p>
      </div>
    </Adrift>
  )
}
