import type { AlmanacChapterId } from '@hollowtide/contracts'

interface Props { title: string; text: string | null; initial?: AlmanacChapterId }

export function Passage({ title, text, initial }: Props) {
  if (!text) return null
  return (
    <section className="passage">
      <h3>{title}</h3>
      {initial
        ? (
            <p>
              <span className="initial" data-element={initial} aria-hidden>{text[0]}</span>
              <span className="sr-only">{text[0]}</span>
              {text.slice(1)}
            </p>
          )
        : <p>{text}</p>}
    </section>
  )
}
