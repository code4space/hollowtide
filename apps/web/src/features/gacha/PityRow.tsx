import type { CSSProperties } from 'react'
import type { GachaState } from '@hollowtide/contracts'
import { Button } from '../../ui/Button'
import type { Chapter } from './book/OddsBook'
import { drawsLeft, LANTERNS, lanternStates } from './lanterns'

interface Props { pity: GachaState['pity']; low: boolean; onOpen: (chapter: Chapter) => void }

const Sign = ({ name }: { name: 'book' | 'scales' }) => <i className="glade-sign" data-name={name} aria-hidden />
const SEAL_STATES = 3

// One more lantern share with every draw, the starred one is sure
export function PityRow({ pity, low, onOpen }: Props) {
  const left = drawsLeft(pity)
  const { rareTier, drawsSinceRare, guaranteedAt } = pity
  const seal = left === 1 ? SEAL_STATES : Math.min(SEAL_STATES - 1, Math.floor((drawsSinceRare / guaranteedAt) * SEAL_STATES))
  return (
    <section className="pity-row" aria-label="The way to a rare driftkin">
      <div className="lantern-cord" aria-hidden hidden={low}>
        {lanternStates(pity).map((state, i) => (
          <i key={i} style={{ '--state': state + (i === LANTERNS - 1 ? 4 : 0), '--i': i } as CSSProperties} />
        ))}
      </div>
      <div className="pity-note">
        <p className="pill" data-testid="pity-count">
          <i className="pity-seal" style={{ '--state': seal } as CSSProperties} aria-hidden />
          <span className="pity-words">{left === 1 ? `The next guest is tier ${rareTier} or higher` : `Tier ${rareTier}+ within ${left} draws`}</span>
          <span className="pity-steps">{drawsSinceRare}/{guaranteedAt}</span>
        </p>
        <Button size="small" tone="dark" hint="o" onClick={() => onOpen('who')} aria-label="Odds" data-testid="open-odds">
          <Sign name="scales" /><span className="sign-word">Odds</span>
        </Button>
        <Button size="small" tone="dark" hint="v" onClick={() => onOpen('visitors')} aria-label="Visitors" data-testid="open-visitors">
          <Sign name="book" /><span className="sign-word">Visitors</span>
        </Button>
      </div>
    </section>
  )
}
