import type { BattleView, FactView } from '@hollowtide/contracts'
import { chainHint } from '../chainHint'
import { fallenOf } from '../commands'
import { AIM_NAMES, type Card } from './cards'
import type { DeckState } from './deckState'

export interface Line { title: string; aim?: string; text: string; facts: FactView[] }

const reasonOf = ({ state, wait, name, call }: Card) => {
  if (call) return call.reason && `${call.reason}.`
  if (state === 'cooling') return `${name} is ready in ${wait} ${wait === 1 ? 'turn' : 'turns'}.`
  if (state === 'muffled') return 'Muffled: abilities are out of reach.'
  if (state === 'charging') return 'It needs 100 Momentum.'
  return null
}

function targetText(battle: BattleView, card: Card, id: string): string {
  const unit = battle.units.find((one) => one.id === id)!
  const row = battle.forecast.find(({ action, target }) => action === card.action && target === id)
  if (!row) return unit.hp > 0 ? `${unit.hp} of ${unit.maxHp} HP` : 'Lies down, but listens'
  const chain = card.id === 'attack' ? null : chainHint(unit)
  const notes = [
    row.effect === 'weak' && 'a weak spot', row.effect === 'resist' && 'it resists', row.reaction && `sets off ${row.reaction.name}`,
    chain && `chain ${chain.more}${chain.cracks ? ' and cracks Guard' : ''}`,
    unit.side === 1 && unit.effects.taunting && 'it draws every attack', row.breaks && 'breaks its Guard', row.fells && 'fells it', row.holds && 'but it cannot fall yet',
  ].filter(Boolean)
  return `about ${row.damage} damage${notes.length ? `, ${notes.join(', ')}` : ''}`
}

function aimOf(battle: BattleView, card: Card) {
  if (card.call && card.aim === 'self') return battle.units.find(({ id }) => id === battle.activeUnit)?.name
  const [first, second] = card.aim === 'fallen' ? fallenOf(battle) : []
  return first && !second ? first.name : AIM_NAMES[card.aim] || undefined
}

// One line that explains whatever is chosen
export function lineOf(battle: BattleView, card: Card, { step, target, armed }: DeckState): Line {
  if (step === 'target' && target) {
    const unit = battle.units.find((one) => one.id === target)
    const forecast = battle.forecast.some((row) => row.action === card.action && row.target === target)
    return { title: `${card.name}: ${unit?.name}`, text: targetText(battle, card, target), facts: forecast ? [] : card.facts }
  }
  const aim = aimOf(battle, card)
  return {
    title: card.name, aim: armed && aim ? `${aim}: press again` : aim, facts: card.facts,
    text: [reasonOf(card), card.facts.length === 0 && card.text].filter(Boolean).join(' '),
  }
}
