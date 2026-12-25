import type { CSSProperties } from 'react'
import type { GachaState } from '@hollowtide/contracts'
import { Button } from '../../ui/Button'
import { drawsLeft, LANTERNS, lanternStates } from './lanterns'

// One more lantern share with every draw, the starred one is sure
export function LanternRow({ pity, onOdds }: { pity: GachaState['pity']; onOdds: () => void }) {
  const left = drawsLeft(pity)
  const { rareTier, drawsSinceRare, guaranteedAt } = pity
  return (
    <section className="lantern-row" aria-label="The way to a rare driftkin">
      <div className="lantern-cord" aria-hidden>
        {lanternStates(pity).map((state, i) => (
          <i key={i} style={{ '--state': state + (i === LANTERNS - 1 ? 4 : 0), '--i': i } as CSSProperties} />
        ))}
      </div>
      <div className="lantern-note">
        <p className="pill" data-testid="pity-count">
          {left === 1 ? `The next draw is tier ${rareTier} or higher` : `Tier ${rareTier}+ within ${left} draws`}
          <span className="lantern-steps">{drawsSinceRare}/{guaranteedAt}</span>
        </p>
        <Button size="small" tone="dark" hint="o" onClick={onOdds} data-testid="open-odds">Odds</Button>
      </div>
    </section>
  )
}
