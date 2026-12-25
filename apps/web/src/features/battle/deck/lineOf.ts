import type { BattleView } from '@hollowtide/contracts'
import { AIM_NAMES, type Card } from './cards'
import type { DeckState } from './deckState'

export interface Line { title: string; aim?: string; text: string }

const reasonOf = ({ state, wait, name }: Card) => {
  if (state === 'cooling') return `${name} is ready in ${wait} ${wait === 1 ? 'turn' : 'turns'}.`
  if (state === 'muffled') return 'Muffled: abilities are out of reach.'
  if (state === 'charging') return 'It needs 100 Momentum.'
  return null
}

function targetText(battle: BattleView, card: Card, id: string): string {
  const unit = battle.units.find((one) => one.id === id)!
  const row = battle.forecast.find(({ action, target }) => action === card.action && target === id)
  if (!row) return `${unit.hp} of ${unit.maxHp} HP`
  const notes = [
    row.effect === 'weak' && 'a weak spot', row.effect === 'resist' && 'it resists', row.reaction && `sets off ${row.reaction.name}`,
    row.breaks && 'breaks its Guard', row.fells && 'fells it',
  ].filter(Boolean)
  return `about ${row.damage} damage${notes.length ? `, ${notes.join(', ')}` : ''}`
}

// One line that explains whatever is chosen
export function lineOf(battle: BattleView, card: Card, { step, target, armed }: DeckState, items: { id: string; name: string; description: string }[]): Line {
  if (step === 'items') {
    const item = items.find(({ id }) => id === target)
    return { title: item?.name ?? 'Items', text: item?.description ?? '', aim: 'Free' }
  }
  if (step === 'target' && target) {
    const unit = battle.units.find((one) => one.id === target)
    return { title: `${card.name}: ${unit?.name}`, text: targetText(battle, card, target) }
  }
  const reason = reasonOf(card)
  const aim = AIM_NAMES[card.aim] || undefined
  return { title: card.name, aim: armed && aim ? `${aim}: press again` : aim, text: [reason, card.text].filter(Boolean).join(' ') }
}
