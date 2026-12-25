import type { BattleAction, BattleView, Element, ForecastView, SkillSlot, SkillTarget, UnitView } from '@hollowtide/contracts'
import { alliesOf, enemiesOf, FINISHER_COST, targetableEnemies } from '../commands'

export type CardId = 'attack' | SkillSlot | 'guard' | 'items' | 'finisher'
export type Aim = SkillTarget | 'anyone' | 'none'
export type CardState = 'ready' | 'cooling' | 'muffled' | 'locked' | 'empty' | 'charging'

export interface Card {
  id: CardId
  key: string
  name: string
  text: string
  element: Element | null
  aim: Aim
  state: CardState
  // Turns until it is ready
  wait: number
  // Name of its rows in the forecast
  action: string | null
}

export const CARD_KEYS: Record<CardId, string> = { attack: '1', knack: '2', element: '3', signature: '4', guard: '5', items: '6', finisher: 'f' }
export const SLOTS: SkillSlot[] = ['knack', 'element', 'signature']
export const AIM_NAMES: Record<Aim, string> = { enemy: 'One foe', foes: 'All foes', ally: 'One ally', anyone: 'Anyone', team: 'Your team', self: 'Itself', none: '' }

type Skill = UnitView['skills'][number]

function skillCard(slot: SkillSlot, skill: Skill | undefined, muffled: boolean): Card {
  const shared = { id: slot, key: CARD_KEYS[slot] }
  if (!skill) return { ...shared, name: 'Not learned', text: 'It has yet to learn this one.', element: null, aim: 'none', state: 'locked', wait: 0, action: null }
  const state = muffled ? 'muffled' : skill.cooldownLeft > 0 ? 'cooling' : 'ready'
  return { ...shared, name: skill.name, text: skill.description, element: skill.element, aim: skill.anyone ? 'anyone' : skill.target, state, wait: skill.cooldownLeft, action: skill.id }
}

export function cardsOf(battle: BattleView, actor: UnitView): Card[] {
  const muffled = actor.conditions.some(({ id }) => id === 'muffled')
  const [element = null] = actor.elements
  const charged = battle.momentum[actor.side] >= FINISHER_COST
  return [
    { id: 'attack', key: '1', name: 'Attack', text: 'A plain strike. Fills your Momentum.', element, aim: 'enemy', state: 'ready', wait: 0, action: 'attack' },
    ...SLOTS.map((slot) => skillCard(slot, actor.skills.find((skill) => skill.slot === slot), muffled)),
    { id: 'guard', key: '5', name: 'Guard', text: 'Raise a barrier and mend some Guard.', element: null, aim: 'self', state: 'ready', wait: 0, action: null },
    {
      id: 'items', key: '6', name: 'Items', element: null, aim: 'none', wait: 0, action: null,
      state: actor.items.length ? 'ready' : 'empty', text: actor.items.length ? 'Using one does not end the turn.' : 'The bag is empty.',
    },
    ...(actor.finisher
      ? [{
          id: 'finisher' as const, key: CARD_KEYS.finisher, name: actor.finisher.name, text: actor.finisher.description, element,
          aim: actor.role === 'Support' ? 'team' as const : 'enemy' as const, state: charged ? 'ready' as const : 'charging' as const, wait: 0, action: 'finisher',
        }]
      : []),
  ]
}

export const isAimed = ({ aim }: Card) => aim === 'enemy' || aim === 'ally' || aim === 'anyone'
export const isReady = ({ state }: Card) => state === 'ready'

export function forecastOf(battle: BattleView, card: Card | undefined): Map<string, ForecastView> {
  const rows = card?.action && card.state === 'ready' ? battle.forecast.filter(({ action }) => action === card.action) : []
  return new Map(rows.map((row) => [row.target, row]))
}

// The forecast knows who may be aimed at
export function targetsOf(battle: BattleView, actor: UnitView, card: Card | undefined): UnitView[] {
  if (!card || card.state !== 'ready') return []
  const forecast = forecastOf(battle, card)
  switch (card.aim) {
    case 'enemy': return forecast.size ? enemiesOf(battle).filter(({ id }) => forecast.has(id)) : targetableEnemies(battle)
    case 'foes': return enemiesOf(battle)
    case 'ally':
    case 'team': return alliesOf(battle)
    case 'anyone': return [...targetableEnemies(battle), ...alliesOf(battle)]
    case 'self': return [actor]
    case 'none': return []
  }
}

// Whoever has the most to swallow
const effectsOn = ({ side, status, conditions }: UnitView) =>
  side === 0 ? Number(status !== null) + conditions.filter(({ good }) => !good).length : conditions.filter(({ good }) => good).length
const richest = (targets: UnitView[]) => [...targets].sort((a, b) => effectsOn(b) - effectsOn(a))[0]?.id ?? null

// Last target, sure kill, hardest hit, most hurt
export function firstTarget(targets: UnitView[], card: Card, forecast: Map<string, ForecastView>, last: string | null): string | null {
  const known = targets.find(({ id }) => id === last)
  if (known) return known.id
  if (card.aim === 'anyone') return richest(targets)
  if (card.aim === 'ally') return [...targets].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]?.id ?? null
  const worth = ({ id }: UnitView) => (forecast.get(id)?.fells ? 1e6 : 0) + (forecast.get(id)?.damage ?? 0)
  return [...targets].sort((a, b) => worth(b) - worth(a))[0]?.id ?? null
}

export function toAction(card: Card, actor: UnitView, target: string): BattleAction | null {
  if (card.id === 'guard') return { type: 'defend' }
  if (card.id === 'items' || !card.action) return null
  if (card.id === 'attack' || card.id === 'finisher') return { type: card.id, target }
  return { type: 'skill', skillId: card.action, target: card.aim === 'team' || card.aim === 'self' ? actor.id : target }
}
