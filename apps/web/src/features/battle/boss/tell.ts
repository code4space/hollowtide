import type { BattleView, UnitView } from '@hollowtide/contracts'
import { foesOf, isRaised } from './figure'

// Turns of others before it is up, null once nobody knows
export function turnsUntil({ order, nextOrder, activeUnit }: BattleView, unit: string): number | null {
  const ahead = [...order.slice(Math.max(0, order.indexOf(activeUnit ?? ''))), ...nextOrder]
  const at = ahead.indexOf(unit, ahead[0] === unit && activeUnit === unit ? 1 : 0)
  return at < 0 ? null : at
}

export interface Tell { unit: UnitView; id: string; name: string; text: string; answer: string; target: UnitView | null; turns: number | null }

// The one raised blow that matters most
export function tellOf(battle: BattleView): Tell | null {
  const danger = { high: 2, medium: 1, low: 0 }
  const [unit] = foesOf(battle).filter(isRaised).sort((a, b) => danger[b.intent!.danger] - danger[a.intent!.danger])
  if (!unit) return null
  const { label, text = '', answer = '', targetId } = unit.intent!
  const id = unit.skills.find(({ name }) => name === label)?.id ?? unit.ultimate?.id ?? ''
  return { unit, id, name: label, text, answer, target: battle.units.find((one) => one.id === targetId) ?? null, turns: turnsUntil(battle, unit.id) }
}
