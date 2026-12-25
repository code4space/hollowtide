import type { CSSProperties } from 'react'
import type { Element } from '@hollowtide/contracts'

const COUNT = 26

export const Confetti = ({ elements }: { elements: Element[] }) => (
  <div className="confetti" aria-hidden>
    {Array.from({ length: COUNT }, (_, index) => (
      <i
        key={index}
        data-element={elements[index % elements.length]}
        style={{ left: `${(index * 61 + 7) % 100}%`, '--wait': `${(index * 137) % 1500}ms`, '--fall': `${2400 + ((index * 211) % 1500)}ms`, '--sway': index % 2 ? 1 : -1 } as CSSProperties}
      />
    ))}
  </div>
)
