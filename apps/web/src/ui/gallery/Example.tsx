import type { ReactNode } from 'react'

export const Example = ({ code, children }: { code: string; children: ReactNode }) => (
  <figure className="example">
    <div className="example-stand">{children}</div>
    <figcaption>
      <code>{code}</code>
    </figcaption>
  </figure>
)
