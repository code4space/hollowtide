import type { CSSProperties } from 'react'
import type { Charm, EncounterView, Touch } from '@hollowtide/contracts'
import { resourceIcon } from '../../lib/art'
import { formatChance } from '../../lib/game'
import { Icon } from '../../ui/Icon'
import { chanceAt, qualitySoFar, type Rules } from './chance'

interface Props { guest: EncounterView; charm: Charm; verdicts: readonly Touch[]; rules: Rules | undefined }

// Climbs with every ring, from the least to the best this bait can do
export function ChanceMeter({ guest, charm, verdicts, rules }: Props) {
  const { least, best } = guest.chances[charm]
  const now = chanceAt(guest, charm, qualitySoFar(guest.approach?.rings ?? [], verdicts, charm), rules)
  return (
    <div className="chance-meter" style={{ '--least': least / 100, '--best': best / 100, '--now': now / 100 } as CSSProperties} data-testid="chance-meter">
      <Icon src={resourceIcon(charm)} size={32} />
      <strong key={now} aria-hidden>{formatChance(now)}</strong>
      <span className="meter-end" aria-hidden>{formatChance(least)}</span>
      <span className="meter-bar" role="meter" aria-label="Chance that it stays" aria-valuemin={0} aria-valuemax={100} aria-valuenow={now} aria-valuetext={formatChance(now)}><i /></span>
      <span className="meter-end" aria-hidden>{formatChance(best)}</span>
    </div>
  )
}
