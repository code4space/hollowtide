import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeBattle, makeUnit } from '../../../test/fixtures'
import { cardsOf } from './cards'
import { DeckLine } from './DeckLine'
import type { Deck } from './useDeck'

const FACTS = [
  { icon: 'damage' as const, text: '130% damage, one foe' },
  { icon: 'debuff' as const, text: 'Marked, target, 2 turns: Takes 25% more damage from hits' },
  { icon: 'heal' as const, text: 'Restores 7% HP, weakest teammate' },
  { icon: 'status' as const, text: '90% chance of burn, target' },
]
const actor = makeUnit('hero', 0)
actor.skills = [{ ...actor.skills[0]!, id: 'lance', name: 'Daystar Lance', facts: FACTS }]
const battle = makeBattle({
  units: [actor, makeUnit('foe', 1)],
  forecast: [{ action: 'lance', target: 'foe', damage: 52, effect: 'weak', fells: false, breaks: false, reaction: null }],
})

// A browser would know the height, here it follows the letters
function withRoomFor(letters: number) {
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(function (this: HTMLElement) { return this.textContent!.length > letters ? 100 : 0 })
}
function aim() {
  const card = cardsOf(battle, actor).find(({ id }) => id === actor.skills[0]!.slot)!
  const deck = { live: true, card, state: { step: 'target', armed: false, target: 'foe' }, calling: false, spread: false, back: () => {} } as unknown as Deck
  render(<DeckLine battle={battle} deck={deck} playing={false} message="" waiting="" />)
  return document.querySelector('.deck-detail')!.textContent!
}

describe('the line above the cards', () => {
  afterEach(() => vi.restoreAllMocks())

  it('says all of it where there is room', () => {
    withRoomFor(500)
    expect(aim()).toBe('Daystar Lance: foeabout 52 damage, a weak spotMarked, 2 turns: Takes 25% more damage from hitsRestores 7% HP, weakest teammate90% chance of burn')
  })
  it('first leaves out what the plate and the card show', () => {
    withRoomFor(125)
    expect(aim()).toBe('foeabout 52 damageMarked, 2 turns: Takes 25% more damage from hitsRestores 7% HP, weakest teammate90% chance of burn')
  })
  it('then what a named effect means, never that it is there', () => {
    withRoomFor(90)
    expect(aim()).toBe('foeabout 52 damageMarked, 2 turnsRestores 7% HP, weakest teammate90% chance of burn')
    expect(screen.queryByText(/more$/)).toBeNull()
  })
  it('counts what still finds no room', () => {
    withRoomFor(50)
    expect(aim()).toBe('foeabout 52 damageMarked, 2 turns+2 more')
  })
  it('gives up in the end instead of measuring forever', () => {
    withRoomFor(0)
    expect(aim()).toContain('about 52 damage')
  })
})
