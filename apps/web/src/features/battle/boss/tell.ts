import type { BattleView, BossGauge, UnitView } from '@hollowtide/contracts'
import { foesOf, isRaised } from './figure'
import { showOf } from './registry'

// Turns of others before it is up, null once nobody knows
export function turnsUntil({ order, nextOrder, activeUnit }: BattleView, unit: string): number | null {
  const ahead = [...order.slice(Math.max(0, order.indexOf(activeUnit ?? ''))), ...nextOrder]
  const at = ahead.indexOf(unit, ahead[0] === unit && activeUnit === unit ? 1 : 0)
  return at < 0 ? null : at
}

export interface Tell {
  id: string
  name: string
  text: string
  answer: string
  target: UnitView | null
  // One of them counts, the other is null
  turns: number | null
  rounds: number | null
  // How far the answer has come
  progress: BossGauge | null
}

const DANGER = { high: 2, medium: 1, low: 0 }
const idOf = ({ skills, ultimate }: UnitView, label: string) => skills.find(({ name }) => name === label)?.id ?? ultimate?.id ?? ''
const byId = ({ units }: BattleView, id?: string | null) => units.find((unit) => unit.id === id) ?? null

// Comes by the clock, nobody has raised it
function omenOf(battle: BattleView): Tell | null {
  const lead = foesOf(battle)[0]
  const omen = battle.boss?.omen
  if (!omen || !lead) return null
  const { name, text, answer = '', target, roundsLeft, progress = null } = omen
  return { id: idOf(lead, name), name, text, answer, progress, target: byId(battle, target), turns: null, rounds: roundsLeft }
}

export const raisedBy = (unit: UnitView): string | null => (isRaised(unit) ? idOf(unit, unit.intent!.label) : null)

// The one raised blow that matters most
export function tellOf(battle: BattleView): Tell | null {
  const [unit] = foesOf(battle).filter(isRaised).sort((a, b) => DANGER[b.intent!.danger] - DANGER[a.intent!.danger])
  if (!unit) return omenOf(battle)
  const { label, text = '', answer = '', targetId } = unit.intent!
  const omen = battle.boss?.omen
  return {
    id: idOf(unit, label), name: label, text, answer, target: byId(battle, targetId), turns: turnsUntil(battle, unit.id), rounds: null,
    progress: (omen?.name === label && omen.progress) || null,
  }
}

// The one it hangs over could still guard
export function guardsNow(battle: BattleView): boolean {
  const tell = tellOf(battle)
  return Boolean(tell?.target && tell.target.id === battle.activeUnit && showOf(battle)?.tells[tell.id]?.guards)
}
