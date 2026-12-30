import type { ReactNode } from 'react'

// One part of a file, without a frame of its own
export const Part = ({ title, note, acts, children, testId }: { title: string; note?: ReactNode; acts?: ReactNode; children?: ReactNode; testId?: string }) => (
  <section className="adm-part" data-testid={testId}>
    <header>
      <div>
        <h2>{title}</h2>
        {note && <p className="muted">{note}</p>}
      </div>
      {acts && <div className="adm-head-acts">{acts}</div>}
    </header>
    {children}
  </section>
)
