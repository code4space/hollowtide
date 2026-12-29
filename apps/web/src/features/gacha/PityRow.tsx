import type { CSSProperties } from 'react'
import type { GachaState } from '@hollowtide/contracts'
import { placeIcon } from '../../lib/art'
import { formatChance } from '../../lib/game'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import type { Chapter } from './book/OddsBook'
import { drawsLeft, LANTERNS, lanternStates } from './lanterns'

interface Props { state: Pick<GachaState, 'pity' | 'standing' | 'place'>; low: boolean; onOpen: (chapter: Chapter) => void; onTravel: () => void }

const Sign = ({ name }: { name: 'book' | 'scales' }) => <i className="glade-sign" data-name={name} aria-hidden />
const SEAL_STATES = 3

function promiseOf({ pity, standing }: Pick<GachaState, 'pity' | 'standing'>): string {
  const { rareTier, chance } = pity
  const left = drawsLeft(pity)
  // The rare wait for a captain with friends
  if (standing.tier < rareTier) return `Tier ${rareTier}+ comes from ${standing.next?.at} kinds befriended`
  if (left === 1) return `The next search brings tier ${rareTier} or higher`
  return `Tier ${rareTier}+ within ${left} searches, now ${formatChance(chance)}`
}

// One more lantern share with every search, the starred one is sure
export function PityRow({ state, low, onOpen, onTravel }: Props) {
  const { pity } = state
  const { drawsSinceRare, guaranteedAt } = pity
  const seal = drawsLeft(pity) === 1 ? SEAL_STATES : Math.min(SEAL_STATES - 1, Math.floor((drawsSinceRare / guaranteedAt) * SEAL_STATES))
  return (
    <section className="pity-row" aria-label="The way to a rare Familiar">
      <div className="lantern-cord" aria-hidden hidden={low}>
        {lanternStates(pity).map((lit, i) => (
          <i key={i} style={{ '--state': lit + (i === LANTERNS - 1 ? 4 : 0), '--i': i } as CSSProperties} />
        ))}
      </div>
      <div className="pity-note">
        <Button size="small" tone="dark" hint="t" className="open-chart" onClick={onTravel} aria-label="Travel to another hollow" data-testid="open-travel">
          <Icon src={placeIcon(state.place)} size={24} /><span className="sign-word">Travel</span>
        </Button>
        <p className="pill" data-testid="pity-count">
          <i className="pity-seal" style={{ '--state': seal } as CSSProperties} aria-hidden />
          <span className="pity-words">{promiseOf(state)}</span>
          <span className="pity-steps">{Math.min(drawsSinceRare, guaranteedAt)}/{guaranteedAt}</span>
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
