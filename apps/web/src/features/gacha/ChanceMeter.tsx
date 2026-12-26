import type { CSSProperties } from 'react'
import type { Charm, EncounterView, Touch } from '@hollowtide/contracts'
import { portraitOf, resourceIcon } from '../../lib/art'
import { formatChance } from '../../lib/game'
import { Icon } from '../../ui/Icon'
import { chanceAt, qualitySoFar, type Rules } from './chance'
import { trustWord } from './words'

interface Props { guest: EncounterView; charm: Charm; verdicts: readonly Touch[]; rules: Rules | undefined }

// Its trust, as the way to the bait. Every good touch lets it come a little closer
export function ChanceMeter({ guest, charm, verdicts, rules }: Props) {
  const { least, best } = guest.chances[charm]
  const after = (touches: readonly Touch[]) => chanceAt(guest, charm, qualitySoFar(guest.approach?.rings ?? [], touches, charm), rules)
  const now = after(verdicts)
  const gain = Math.round((now - after(verdicts.slice(0, -1))) * 10) / 10
  const way = best > least ? Math.min(1, Math.max(0, (now - least) / (best - least))) : 1
  const word = trustWord(way)
  return (
    <div className="chance-meter" style={{ '--way': way } as CSSProperties} data-testid="chance-meter">
      <span className="meter-word" aria-hidden><b key={word}>{word}</b></span>
      <span className="meter-now" aria-hidden>
        {gain > 0 && <i key={verdicts.length} className="meter-gain">+{formatChance(gain)}</i>}
        <strong key={now}>{formatChance(now)}</strong>
      </span>
      <span className="meter-bar" role="meter" aria-label="Chance that it stays" aria-valuemin={0} aria-valuemax={100} aria-valuenow={now} aria-valuetext={`${formatChance(now)}, ${word}`}>
        <i className="meter-fill" />
        <Icon src={resourceIcon(charm)} size={32} />
        <span className="meter-walker"><img key={gain > 0 ? verdicts.length : 0} src={portraitOf(guest.species.sprite)} alt="" draggable={false} data-glad={gain > 0 || undefined} /></span>
      </span>
    </div>
  )
}
