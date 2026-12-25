import type { AlmanacPage } from '@hollowtide/contracts'
import { Bar } from '../../../ui/Bar'
import { STEPS } from '../chapters'

export function Knowledge({ level, next }: AlmanacPage['knowledge']) {
  return (
    <section className="passage knowledge" data-testid="almanac-knowledge">
      <h3>Your knowledge of it</h3>
      <ol className="steps">
        {STEPS.map((name, i) => <li key={name} data-on={i < level} aria-current={i + 1 === level ? 'step' : undefined}><span aria-hidden />{name}</li>)}
      </ol>
      {next
        ? (
            <div className="knowledge-next">
              <p>To be <strong>{next.name}</strong>:</p>
              {next.needs.map(({ text, progress, target }) => (
                <div key={text} className="need">
                  <span>{text}</span>
                  <span className="need-count">{progress} of {target}</span>
                  <Bar label={text} value={progress} max={target} />
                </div>
              ))}
            </div>
          )
        : <p>There is nothing left to study. What it makes of you is another matter, and kept elsewhere.</p>}
    </section>
  )
}
