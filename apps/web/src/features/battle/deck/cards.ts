import type { BattleAction, BattleView, CommandId, CommandTarget, Element, FactView, ForecastView, SkillSlot, SkillTarget, ThreatView, UnitView } from '@hollowtide/contracts'
import { alliesOf, enemiesOf, fallenOf, isVisible, ULTIMATE_COST, targetableEnemies } from '../commands'

// 'captain' only opens the commands on small screens
export type CardId = 'attack' | SkillSlot | 'guard' | 'ultimate' | 'captain' | CommandId
export type Aim = SkillTarget | CommandTarget | 'anyone' | 'none'
export type CardState = 'ready' | 'cooling' | 'muffled' | 'locked' | 'charging' | 'blocked'

export interface Card {
  id: CardId
  key: string
  name: string
  text: string
  facts: FactView[]
  element: Element | null
  aim: Aim
  state: CardState
  // Turns until it is ready
  wait: number
  // Name of its rows in the forecast
  action: string | null
  // Only commands have it
  call?: { id: CommandId; cost: number; reason: string | null }
}

const CARD_KEYS = { attack: '1', knack: '2', element: '3', signature: '4', guard: '5', ultimate: 'f' }
export const SLOTS: SkillSlot[] = ['knack', 'element', 'signature']
export const AIM_NAMES: Record<Aim, string> = { enemy: 'One foe', foes: 'All foes', ally: 'One ally', fallen: 'One who fell', anyone: 'Anyone', team: 'Your team', self: 'Itself', none: '' }

type Skill = UnitView['skills'][number]

function skillCard(slot: SkillSlot, skill: Skill | undefined, muffled: boolean): Card {
  const shared = { id: slot, key: CARD_KEYS[slot] }
  if (!skill) return { ...shared, name: 'Not learned', text: 'It has yet to learn this one.', facts: [], element: null, aim: 'none', state: 'locked', wait: 0, action: null }
  const state = muffled ? 'muffled' : skill.cooldownLeft > 0 ? 'cooling' : 'ready'
  return { ...shared, name: skill.name, text: skill.description, facts: skill.facts, element: skill.element, aim: skill.anyone ? 'anyone' : skill.target, state, wait: skill.cooldownLeft, action: skill.id }
}

export function cardsOf(battle: BattleView, actor: UnitView): Card[] {
  const muffled = actor.conditions.some(({ id }) => id === 'muffled')
  const [element = null] = actor.elements
  const charged = battle.momentum[actor.side] >= ULTIMATE_COST
  return [
    { id: 'attack', key: '1', name: 'Attack', text: 'A plain strike. Fills your Momentum.', facts: [], element, aim: 'enemy', state: 'ready', wait: 0, action: 'attack' },
    ...SLOTS.map((slot) => skillCard(slot, actor.skills.find((skill) => skill.slot === slot), muffled)),
    { id: 'guard', key: '5', name: 'Guard', text: 'Raise a barrier and mend some Guard.', facts: [], element: null, aim: 'self', state: 'ready', wait: 0, action: null },
    ...(actor.ultimate
      ? [{
          id: 'ultimate' as const, key: CARD_KEYS.ultimate, name: actor.ultimate.name, text: actor.ultimate.description, facts: actor.ultimate.facts, element: actor.ultimate.element,
          aim: actor.ultimate.target, state: charged ? 'ready' as const : 'charging' as const, wait: 0, action: 'ultimate',
        }]
      : []),
  ]
}

export const isAimed = ({ aim }: Card) => aim === 'enemy' || aim === 'ally' || aim === 'anyone' || aim === 'fallen'
export const isReady = ({ state }: Card) => state === 'ready'

export function forecastOf(battle: BattleView, card: Card | undefined): Map<string, ForecastView> {
  const rows = card?.action && card.state === 'ready' ? battle.forecast.filter(({ action }) => action === card.action) : []
  return new Map(rows.map((row) => [row.target, row]))
}

// What foes would still do to whom, were this card played
export function shelterOf({ shelter }: BattleView, { id, state }: Card): ThreatView[] {
  const action = id === 'guard' ? 'defend' : id
  return (state === 'ready' && shelter?.find((row) => row.action === action)?.threats) || []
}

// A captain is heard past any taunt
function callableFoes(battle: BattleView) {
  const foes = enemiesOf(battle)
  const visible = foes.filter(isVisible)
  return visible.length ? visible : foes
}

// The forecast knows who may be aimed at
export function targetsOf(battle: BattleView, actor: UnitView, card: Card | undefined): UnitView[] {
  if (!card || card.state !== 'ready') return []
  const forecast = forecastOf(battle, card)
  switch (card.aim) {
    case 'enemy':
      if (card.call) return callableFoes(battle)
      return forecast.size ? enemiesOf(battle).filter(({ id }) => forecast.has(id)) : targetableEnemies(battle)
    case 'foes': return enemiesOf(battle)
    case 'ally':
    case 'team': return alliesOf(battle)
    case 'anyone': return [...enemiesOf(battle), ...alliesOf(battle)]
    case 'fallen': return fallenOf(battle)
    case 'self': return [actor]
    case 'none': return []
  }
}

// Whoever has the most to swallow
const effectsOn = ({ side, status, conditions }: UnitView) =>
  side === 0 ? Number(status !== null) + conditions.filter(({ good }) => !good).length : conditions.filter(({ good }) => good).length
const richest = (targets: UnitView[]) => [...targets].sort((a, b) => effectsOn(b) - effectsOn(a))[0]?.id ?? null

const DANGER = { low: 1, medium: 2, high: 3 }
const dangerOf = ({ intent }: UnitView) => (intent ? DANGER[intent.danger] : 0)

// Sure kill, last target, hardest hit, most hurt
export function firstTarget(targets: UnitView[], card: Card, forecast: Map<string, ForecastView>, last: string | null): string | null {
  const doomed = targets.filter(({ id }) => forecast.get(id)?.fells)
  const known = targets.find(({ id }) => id === last)
  if (known && (!doomed.length || doomed.includes(known))) return known.id
  if (card.aim === 'anyone') return richest(targets)
  if (card.aim === 'ally') return [...targets].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]?.id ?? null
  if (card.call) return [...targets].sort((a, b) => dangerOf(b) - dangerOf(a))[0]?.id ?? null
  // More than it has left is wasted
  const worth = ({ id, hp, barrier }: UnitView) => Math.min(forecast.get(id)?.damage ?? 0, hp + barrier)
  return [...(doomed.length ? doomed : targets)].sort((a, b) => worth(b) - worth(a))[0]?.id ?? null
}

export function toAction(card: Card, actor: UnitView, target: string): BattleAction | null {
  if (card.id === 'guard') return { type: 'defend' }
  if (card.call) return { type: 'command', commandId: card.call.id, ...(isAimed(card) ? { target } : {}) }
  if (!card.action) return null
  const aimed = card.aim === 'team' || card.aim === 'self' ? actor.id : target
  if (card.id === 'attack' || card.id === 'ultimate') return { type: card.id, target: aimed }
  return { type: 'skill', skillId: card.action, target: aimed }
}
