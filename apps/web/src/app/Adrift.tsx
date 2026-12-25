import type { ReactNode } from 'react'
import './app.css'
import './waiting.css'

// Full page shell while nothing else can be shown
export function Adrift({ children }: { children: ReactNode }) {
  return (
    <div className="screen waiting">
      <div className="waiting-night" aria-hidden>
        <span className="waiting-far" />
        <span className="waiting-boat" />
        <span className="waiting-near" />
      </div>
      <main className="screen-body">
        <div className="adrift">{children}</div>
      </main>
    </div>
  )
}
