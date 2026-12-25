import type { BattleEvent, BattleView, Element, ForecastView, UnitView } from '@hollowtide/contracts'
import { beats, capital, RESIST, WEAK } from '../../../lib/elements'
import type { CardId } from '../../battle/deck/cards'
import type { Judged, Place } from './types'

type Of<Kind extends BattleEvent['t']> = Extract<BattleEvent, { t: Kind }>
export type Damage = Of<'damage'>

// What the role adds to a hit on a weak spot
export const SHARP = 1.15

export const only = <Kind extends BattleEvent['t']>(events: readonly BattleEvent[], kind: Kind) => events.filter((event): event is Of<Kind> => event.t === kind)
export const unitIn = ({ units }: BattleView, id: string | null | undefined) => units.find((unit) => unit.id === id)
export const nameIn = (battle: BattleView, id: string | null | undefined) => unitIn(battle, id)?.name ?? 'It'
export const foesIn = ({ units }: BattleView) => units.filter(({ side, hp }) => side === 1 && hp > 0)
export const friendsIn = ({ units }: BattleView) => units.filter(({ side, hp }) => side === 0 && hp > 0)

export const hitsBy = (events: readonly BattleEvent[], id: string) => only(events, 'damage').filter(({ by, source }) => by === id && source === 'hit')
export const sumOf = (hits: readonly Damage[]) => hits.reduce((sum, { amount }) => sum + amount, 0)

export type Skill = UnitView['skills'][number]
export const cardOf = ({ skills }: UnitView, action: string): CardId =>
  (action === 'attack' || action === 'ultimate' ? action : skills.find(({ id }) => id === action)?.slot ?? 'attack')
export const actionName = (unit: UnitView, action: string) =>
  (action === 'attack' ? 'Attack' : action === 'ultimate' ? unit.ultimate?.name ?? 'its ultimate' : unit.skills.find(({ id }) => id === action)?.name ?? 'that')

export const readyRow = (me: UnitView) => ({ action }: ForecastView) =>
  action !== 'ultimate' && (action === 'attack' || me.skills.some(({ id, cooldownLeft }) => id === action && cooldownLeft === 0))
export const best = (rows: readonly ForecastView[]) => [...rows].sort((a, b) => b.damage - a.damage)[0]
// Leaves something to learn on
export const gentlest = (rows: readonly ForecastView[]) => [...rows].sort((a, b) => a.damage - b.damage)[0]

export const pointAt = (me: UnitView, { action, target }: Pick<ForecastView, 'action' | 'target'>): Place => ({ on: 'card', card: cardOf(me, action), target })

export const elementOfMove = (events: readonly BattleEvent[], unit: string): Element | null => only(events, 'move').findLast((move) => move.unit === unit)?.element ?? null

const listed = (elements: readonly Element[]) => elements.map(capital).join(' and ')
export const beatenWords = (attack: Element, { elements }: UnitView) => listed(elements.filter((element) => beats(attack, element)))
export const resistWords = (attack: Element, { elements }: UnitView) => listed(elements.filter((element) => beats(element, attack)))

// The same hit without the element, for a comparison in words
export function plainOf({ amount, effect }: Damage, attack: Element, target: UnitView, attacker: UnitView | undefined): number {
  const [won, lost] = [target.elements.filter((element) => beats(attack, element)).length, target.elements.filter((element) => beats(element, attack)).length]
  const role = effect === 'weak' && attacker?.role === 'Combat' ? SHARP : 1
  return Math.round(amount / (WEAK ** won * RESIST ** lost * role))
}

export const actionOf = ({ action }: Judged) => (action.type === 'skill' ? action.skillId : action.type === 'command' ? action.commandId : action.type)
export const missed = ({ own }: Judged) => own.some(({ t }) => t === 'miss')

// Several shots at one target read as one hit
export function oneHit(hits: readonly Damage[]): Damage | undefined {
  const [first] = hits
  return first && { ...first, amount: sumOf(hits.filter(({ unit, effect }) => unit === first.unit && effect === first.effect)) }
}
// The first number the server wrote into a description
export const shareIn = (text: string) => Number(/(\d+)%/.exec(text)?.[1] ?? 0) / 100
export const commandIn = ({ captain }: BattleView, id: string) => captain?.commands.find((command) => command.id === id)
