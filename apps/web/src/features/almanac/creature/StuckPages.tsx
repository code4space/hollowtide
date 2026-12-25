import type { AlmanacPage } from '@hollowtide/contracts'
import { uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'

interface Props { title: string; next: AlmanacPage['familiarity']['next']; small?: boolean }

export function StuckPages({ title, next, small = false }: Props) {
  return (
    <section className="stuck" data-small={small} data-testid="almanac-stuck">
      {!small && <img className="stuck-blot" src="/book/inkblot.png" alt="" />}
      <div>
        <h3><Icon src={uiIcon('lock')} /> {title}</h3>
        <p>
          The sea got to these pages and they are stuck together.
          {next && <> They loosen as you get to know each other. Next step: <strong>{next.name}</strong>.</>}
        </p>
        {!small && next && <ul>{next.needs.map(({ text }) => <li key={text}>{text}</li>)}</ul>}
      </div>
    </section>
  )
}
