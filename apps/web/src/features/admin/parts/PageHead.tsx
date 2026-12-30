import type { ReactNode } from 'react'

export const PageHead = ({ title, note, children }: { title: string; note?: ReactNode; children?: ReactNode }) => (
  <header className="adm-head">
    <div>
      <h1>{title}</h1>
      {note && <p>{note}</p>}
    </div>
    {children && <div className="adm-head-acts">{children}</div>}
  </header>
)
