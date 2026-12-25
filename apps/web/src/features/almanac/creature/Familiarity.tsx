import type { AlmanacPage } from '@hollowtide/contracts'
import { Bar } from '../../../ui/Bar'
import { STEPS } from '../chapters'

export function Familiarity({ level, next }: AlmanacPage['familiarity']) {
  return (
    <section className="passage familiarity" data-testid="almanac-familiarity">
      <h3>How well you know each other</h3>
      <ol className="steps">
        {STEPS.map((name, i) => <li key={name} data-on={i < level} aria-current={i + 1 === level ? 'step' : undefined}><span aria-hidden />{name}</li>)}
      </ol>
      {next
        ? (
            <div className="familiarity-next">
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
        : <p>There is nothing left to write down. The rest is between the two of you.</p>}
    </section>
  )
}
