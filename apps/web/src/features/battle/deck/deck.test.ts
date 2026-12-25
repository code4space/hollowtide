import { describe, expect, it } from 'vitest'
import type { ForecastView, SkillSlot, UnitView } from '@hollowtide/contracts'
import { makeBattle, makeUnit } from '../../../test/fixtures'
import { cardsOf, firstTarget, forecastOf, targetsOf, toAction, type CardId } from './cards'
import { deckReducer, FRESH, neighbour, type DeckEvent } from './deckState'

const skill = (slot: SkillSlot, patch: Partial<UnitView['skills'][number]> = {}) => ({
  id: slot, name: slot, description: '', target: 'enemy' as const, element: 'ember' as const, slot, signature: slot === 'signature', cooldown: 2, cooldownLeft: 0, ...patch,
})
const row = (action: string, target: string, damage: number, patch: Partial<ForecastView> = {}): ForecastView =>
  ({ action, target, damage, effect: 'normal', reaction: null, breaks: false, fells: false, ...patch })
const hero = makeUnit('hero', 0, { skills: [skill('knack', { target: 'ally' }), skill('signature', { cooldownLeft: 2, target: 'foes' })] })
const battle = makeBattle({ units: [hero, makeUnit('pal', 0, { hp: 20 }), makeUnit('foe', 1), makeUnit('tank', 1)], forecast: [row('attack', 'foe', 30), row('attack', 'tank', 12)] })
const card = (id: CardId, from = battle, actor = hero) => cardsOf(from, actor).find((item) => item.id === id)!

describe('ability cards', () => {
  it('keeps every key in its place, also for what is not learned yet', () => {
    expect(cardsOf(battle, hero).map(({ key, id, state }) => `${key} ${id} ${state}`)).toEqual([
      '1 attack ready', '2 knack ready', '3 element locked', '4 signature cooling', '5 guard ready', '6 items ready', 'f finisher charging',
    ])
  })

  it('knows a muffled voice, an empty bag and a full wave', () => {
    const quiet = { ...hero, items: [], conditions: [{ id: 'muffled' as const, name: 'Muffled', description: '', turns: 1, good: false }] }
    const states = Object.fromEntries(cardsOf({ ...battle, momentum: [100, 0] }, quiet).map(({ id, state }) => [id, state]))
    expect(states).toMatchObject({ attack: 'ready', knack: 'muffled', signature: 'muffled', items: 'empty', finisher: 'ready' })
  })

  it('aims only where the server allows it', () => {
    const lured = { ...battle, forecast: [row('attack', 'tank', 12)] }
    expect(targetsOf(lured, hero, card('attack')).map(({ id }) => id)).toEqual(['tank'])
    expect(targetsOf(battle, hero, card('knack')).map(({ id }) => id)).toEqual(['hero', 'pal'])
    expect(targetsOf(battle, hero, card('signature'))).toEqual([])
    expect(targetsOf(battle, hero, card('guard')).map(({ id }) => id)).toEqual(['hero'])
  })

  it('offers a sure kill first, then the hardest hit, then the most hurt friend', () => {
    const offer = (rows: ForecastView[], last: string | null = null) => {
      const from = { ...battle, forecast: rows }
      return firstTarget(targetsOf(from, hero, card('attack')), card('attack'), forecastOf(from, card('attack')), last)
    }
    expect(offer([row('attack', 'foe', 30), row('attack', 'tank', 12, { fells: true })])).toBe('tank')
    expect(offer([row('attack', 'foe', 30), row('attack', 'tank', 12)])).toBe('foe')
    expect(offer([row('attack', 'foe', 30), row('attack', 'tank', 12)], 'tank')).toBe('tank')
    expect(firstTarget(targetsOf(battle, hero, card('knack')), card('knack'), new Map(), null)).toBe('pal')
  })

  it('lets an ability for anyone reach both sides, whoever has the most first', () => {
    const eater = makeUnit('hero', 0, { skills: [skill('knack', { target: 'ally', anyone: true })] })
    const good = { id: 'atkUp' as const, name: 'Attack Up', description: '', turns: 2, good: true }
    const from = { ...battle, units: battle.units.map((unit) => (unit.id === 'tank' ? { ...unit, conditions: [good] } : unit.id === 'hero' ? eater : unit)) }
    const swallow = card('knack', from, eater)
    const targets = targetsOf(from, eater, swallow)
    expect(targets.map(({ id }) => id).sort()).toEqual(['foe', 'hero', 'pal', 'tank'])
    expect(firstTarget(targets, swallow, new Map(), null)).toBe('tank')
    expect(toAction(swallow, eater, 'tank')).toEqual({ type: 'skill', skillId: 'knack', target: 'tank' })
  })

  it('speaks the language of the server', () => {
    expect(toAction(card('attack'), hero, 'foe')).toEqual({ type: 'attack', target: 'foe' })
    expect(toAction(card('knack'), hero, 'pal')).toEqual({ type: 'skill', skillId: 'knack', target: 'pal' })
    expect(toAction(card('guard'), hero, 'hero')).toEqual({ type: 'defend' })
    expect(toAction(card('items'), hero, 'hero')).toBeNull()
  })
})

describe('deck steps', () => {
  const run = (...events: DeckEvent[]) => events.reduce(deckReducer, FRESH)

  it('walks from card to target and back', () => {
    const aiming = run({ type: 'aim', card: 'knack', unit: 'hero', target: 'pal' })
    expect(aiming).toMatchObject({ step: 'target', card: 'knack', target: 'pal' })
    expect(deckReducer(aiming, { type: 'back' })).toMatchObject({ step: 'cards', card: 'knack', target: null })
  })

  it('remembers the card of every creature, unless it cools down', () => {
    const used = run({ type: 'aim', card: 'signature', unit: 'hero', target: 'foe' }, { type: 'done' }, { type: 'point', card: 'guard', unit: 'pal' })
    expect(deckReducer(used, { type: 'turn', unit: 'hero', usable: ['attack', 'signature'], queued: null }).card).toBe('signature')
    expect(deckReducer(used, { type: 'turn', unit: 'hero', usable: ['attack'], queued: null }).card).toBe('attack')
    expect(deckReducer(used, { type: 'turn', unit: 'hero', usable: ['attack', 'guard'], queued: 'guard' }).card).toBe('guard')
    expect(used.lastTargets).toEqual(['foe'])
  })

  it('never keeps two selections', () => {
    const pointed = run({ type: 'aim', card: 'attack', unit: 'hero', target: 'foe' }, { type: 'point', card: 'guard', unit: 'hero' })
    expect(pointed).toMatchObject({ step: 'cards', card: 'guard', target: null })
    expect(run({ type: 'arm', card: 'guard', unit: 'hero' }, { type: 'point', card: 'attack', unit: 'hero' }).armed).toBe(false)
  })

  it('goes round the ends', () => {
    expect([neighbour(['a', 'b'], 'b', 1), neighbour(['a', 'b'], 'a', -1), neighbour(['a', 'b'], null, -1), neighbour([], 'a', 1)]).toEqual(['a', 'b', 'b', undefined])
  })
})
