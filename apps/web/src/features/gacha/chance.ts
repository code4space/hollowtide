import type { Balances, Charm, EncounterView, OddsResponse, Press, RingView, Tier, Touch } from '@hollowtide/contracts'
import { CHARMS } from '../../lib/game'
import { judgeTouches, qualityOf } from './approach/judge'

type Met = Pick<EncounterView, 'base' | 'parts' | 'chances'>
export type Rules = Pick<OddsResponse, 'charms' | 'approach' | 'cap' | 'newcomer'>

// What the published numbers come to at this quality. The server has the last word
export function chanceAt({ base, parts, chances }: Met, charm: Charm, quality: number, rules: Rules | undefined): number {
  const { least, best } = chances[charm]
  if (!rules || least === best) return least
  const bonus = 1 + (rules.approach.best - 1) * quality
  const chance = parts.reduce((total, { factor }) => total * factor, base * rules.charms[charm].factor * bonus)
  const luck = rules.newcomer.least + (rules.newcomer.best - rules.newcomer.least) * quality
  const floor = parts.some(({ id }) => id === 'newcomer') ? Math.max(least, luck) : least
  return Math.round(Math.min(best, Math.max(floor, chance)) * 10) / 10
}

// As if every ring still to come were missed, so it can only climb
export function qualitySoFar(rings: readonly RingView[], verdicts: readonly Touch[], charm: Charm): number {
  const ahead = rings.slice(verdicts.length).map(({ decoy }): Touch => (decoy ? 'ignored' : 'missed'))
  return qualityOf([...verdicts, ...ahead], charm)
}

// The lead Familiar touches every ring well, and none perfectly
export const STEADY = 0.5

// Near enough to know how long to hold one's breath
export function roughChance({ approach, chances }: Pick<EncounterView, 'approach' | 'chances'>, charm: Charm, touches: readonly Press[] | null): number {
  const { least, best } = chances[charm]
  const quality = touches ? qualityOf(judgeTouches(approach?.rings ?? [], touches), charm) : STEADY
  return least + (best - least) * quality
}

const FITTING: Record<Tier, Charm> = { 1: 'reed', 2: 'reed', 3: 'shell', 4: 'shell', 5: 'shell', 6: 'pearl', 7: 'pearl', 8: 'pearl' }
// The nearest one first. A moon is never spent on advice
const NEAREST: Record<Charm, readonly Charm[]> = { reed: ['reed', 'shell', 'pearl'], shell: ['shell', 'reed', 'pearl'], pearl: ['pearl', 'shell', 'reed'], moon: [] }
export function adviceFor({ species: { tier }, chances }: Pick<EncounterView, 'species' | 'chances'>, balances: Balances): Charm | null {
  const stocked = NEAREST[FITTING[tier]].filter((charm) => balances[charm] > 0)
  const fitting = stocked[0]
  if (!fitting) return null
  // A dearer one that changes nothing is a waste
  const equal = (charm: Charm) => chances[charm].least >= chances[fitting].least && chances[charm].best >= chances[fitting].best
  return CHARMS.find((charm) => stocked.includes(charm) && equal(charm)) ?? fitting
}
