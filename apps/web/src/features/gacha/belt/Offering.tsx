import type { Balances, Charm, EncounterView, OddsResponse } from '@hollowtide/contracts'
import { useShortcuts } from '../../../input'
import { CHARMS, formatChance, RESOURCE_NAMES } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { adviceFor, chanceAt, STEADY } from '../chance'
import { isLastTry, triesLeft } from '../words'
import { Baits } from './Baits'
import { Recipe } from './Recipe'

interface Props {
  guest: EncounterView
  plain: boolean
  // Everybody stays for one more attempt here
  patient: boolean
  balances: Balances
  odds: OddsResponse | undefined
  lead: string | null
  active: boolean
  laid: Charm | null
  last: Charm | null
  onBait: (charm: Charm) => void
  onEntrust: (charm: Charm) => void
  onRecipe: () => void
}

// Everything that speaks for the player: a friend, a sum, four baits
export function Offering({ guest, plain, patient, balances, odds, lead, active, laid, last, onBait, onEntrust, onRecipe }: Props) {
  const advice = adviceFor(guest, balances)
  const steady = guest.meeting === 'crew' && lead ? advice : null
  useShortcuts({
    ...Object.fromEntries(CHARMS.map((charm, i) => [String(i + 1), { label: `Offer a ${RESOURCE_NAMES[charm]}`, run: () => { if (balances[charm] > 0) onBait(charm) } }])),
    ...(steady && { f: { label: `Let ${lead} do it`, run: () => onEntrust(steady) } }),
    ...(!plain && { i: { label: 'What the chance is made of', run: onRecipe } }),
  }, { active })
  return (
    <div className="belt-main">
      <div className="belt-facts">
        {steady && (
          <Button tone="green" hint="f" className="entrust" onClick={() => onEntrust(steady)} data-testid="entrust">
            Let {lead} do it<span className="entrust-chance">{RESOURCE_NAMES[steady].replace(' Charm', '')}, {formatChance(chanceAt(guest, steady, STEADY, odds))}</span>
          </Button>
        )}
        {!plain && <Recipe guest={guest} onOpen={onRecipe} />}
        <p className="tries" data-last={isLastTry(guest) || undefined} data-testid="tries">
          {Array.from({ length: guest.attempts }, (_, i) => <i key={i} data-used={i < guest.refusals || undefined} data-patience={(patient && i === guest.attempts - 1) || undefined} aria-hidden />)}
          <span>{triesLeft(guest)}{patient && !plain && <small>one from patience</small>}</span>
        </p>
      </div>
      <Baits guest={guest} balances={balances} advice={advice} laid={laid} last={last} rules={odds?.charms} onChoose={onBait} />
    </div>
  )
}
