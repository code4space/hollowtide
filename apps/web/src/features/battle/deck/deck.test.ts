import { describe, expect, it } from 'vitest'
import type { ForecastView, SkillSlot, UnitView } from '@hollowtide/contracts'
import { makeBattle, makeCaptain, makeUnit } from '../../../test/fixtures'
import { callsOf } from './calls'
import { cardsOf, firstTarget, forecastOf, targetsOf, toAction, type CardId } from './cards'
import { deckReducer, FRESH, neighbour, type DeckEvent } from './deckState'
import { lineOf } from './lineOf'

const skill = (slot: SkillSlot, patch: Partial<UnitView['skills'][number]> = {}) => ({
  id: slot, name: slot, description: '', target: 'enemy' as const, element: 'ember' as const, slot, signature: slot === 'signature', cooldown: 2, cooldownLeft: 0, facts: [], ...patch,
})
const row = (action: string, target: string, damage: number, patch: Partial<ForecastView> = {}): ForecastView =>
  ({ action, target, damage, effect: 'normal', reaction: null, breaks: false, fells: false, ...patch })
const hero = makeUnit('hero', 0, { skills: [skill('knack', { target: 'ally' }), skill('signature', { cooldownLeft: 2, target: 'foes' })] })
const battle = makeBattle({ units: [hero, makeUnit('pal', 0, { hp: 20 }), makeUnit('foe', 1), makeUnit('tank', 1)], forecast: [row('attack', 'foe', 30), row('attack', 'tank', 12)] })
const card = (id: CardId, from = battle, actor = hero) => cardsOf(from, actor).find((item) => item.id === id)!

describe('ability cards', () => {
  it('keeps every key in its place, also for what is not learned yet', () => {
    expect(cardsOf(battle, hero).map(({ key, id, state }) => `${key} ${id} ${state}`)).toEqual([
      '1 attack ready', '2 knack ready', '3 element locked', '4 signature cooling', '5 guard ready', 'f ultimate charging',
    ])
  })

  it('knows a muffled voice and a full wave', () => {
    const quiet = { ...hero, conditions: [{ id: 'muffled' as const, name: 'Muffled', description: '', turns: 1, good: false }] }
    const states = Object.fromEntries(cardsOf({ ...battle, momentum: [100, 0] }, quiet).map(({ id, state }) => [id, state]))
    expect(states).toMatchObject({ attack: 'ready', knack: 'muffled', signature: 'muffled', ultimate: 'ready' })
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
    expect(offer([row('attack', 'foe', 30, { fells: true }), row('attack', 'tank', 12)], 'tank')).toBe('foe')
    expect(offer([row('attack', 'foe', 30, { fells: true }), row('attack', 'tank', 12, { fells: true })], 'tank')).toBe('tank')
    const scarred = { ...battle, units: [hero, makeUnit('foe', 1, { hp: 4, barrier: 1 }), makeUnit('tank', 1)], forecast: [row('attack', 'foe', 90, { holds: true }), row('attack', 'tank', 40)] }
    expect(firstTarget(targetsOf(scarred, hero, card('attack')), card('attack'), forecastOf(scarred, card('attack')), null)).toBe('tank')
    expect(firstTarget(targetsOf(battle, hero, card('knack')), card('knack'), new Map(), null)).toBe('pal')
  })

  it('says when enough is not enough yet', () => {
    const from = { ...battle, forecast: [row('attack', 'foe', 900, { holds: true })] }
    expect(lineOf(from, card('attack'), { ...FRESH, step: 'target', target: 'foe' }).text).toBe('about 900 damage, but it cannot fall yet')
  })

  it('says why nobody else can be aimed at', () => {
    const tank = makeUnit('tank', 1, { effects: { ...makeUnit('tank', 1).effects, taunting: true } })
    const from = { ...battle, units: [hero, makeUnit('foe', 1), tank], forecast: [row('attack', 'tank', 12)] }
    expect(lineOf(from, card('attack'), { ...FRESH, step: 'target', target: 'tank' }).text).toBe('about 12 damage, it draws every attack')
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
    expect(toAction(card('ultimate'), hero, 'foe')).toEqual({ type: 'ultimate', target: 'foe' })
  })
})

describe('commands', () => {
  const fallen = makeUnit('late', 0, { hp: 0 })
  const field = makeBattle({
    units: [hero, makeUnit('pal', 0, { hp: 20 }), fallen, makeUnit('foe', 1), makeUnit('tank', 1, { effects: { ...makeUnit('tank', 1).effects, taunting: true }, intent: { label: 'Slam', targetId: 'hero', danger: 'high' } })],
    captain: makeCaptain(['press', 'mend', 'gap', 'toll', 'notYet']),
  })
  const call = (id: CardId, from = field) => callsOf(from).find((item) => item.id === id)!
  const heard = (id: CardId) => targetsOf({ ...field, captain: makeCaptain([id as 'press']) }, hero, call(id, { ...field, captain: makeCaptain([id as 'press']) })).map((unit) => unit.id)

  it('puts up to four of them on their own keys', () => {
    expect(callsOf(field).map(({ id, key, state }) => `${key} ${id} ${state}`)).toEqual(['6 press ready', '7 mend ready', '8 gap ready', '9 toll ready'])
    expect(callsOf(makeBattle())).toEqual([])
  })

  it('reaches the team, the wounded, the fallen, itself and any foe past a taunt', () => {
    expect([heard('press'), heard('mend'), heard('gap'), heard('notYet'), heard('toll')]).toEqual([['hero', 'pal'], ['hero', 'pal'], ['hero'], ['late'], ['foe', 'tank']])
  })

  it('turns to the most dangerous foe first', () => {
    expect(firstTarget(targetsOf(field, hero, call('toll')), call('toll'), new Map(), null)).toBe('tank')
    expect(firstTarget(targetsOf(field, hero, call('toll')), call('toll'), new Map(), 'foe')).toBe('foe')
  })

  it('names a target only where the server wants one', () => {
    expect(toAction(call('press'), hero, 'hero')).toEqual({ type: 'command', commandId: 'press' })
    expect(toAction(call('gap'), hero, 'hero')).toEqual({ type: 'command', commandId: 'gap' })
    expect(toAction(call('mend'), hero, 'pal')).toEqual({ type: 'command', commandId: 'mend', target: 'pal' })
    expect(toAction(call('toll'), hero, 'foe')).toEqual({ type: 'command', commandId: 'toll', target: 'foe' })
  })

  it('says why one cannot be given', () => {
    const captain = makeCaptain(['press', 'mend', 'gap'])
    captain.commands[0] = { ...captain.commands[0]!, restLeft: 2, blocked: 'Ready again in 2 rounds' }
    captain.commands[1] = { ...captain.commands[1]!, blocked: 'Needs 4 Resolve' }
    const from = { ...field, captain }
    expect(callsOf(from).map(({ state }) => state)).toEqual(['cooling', 'blocked', 'ready'])
    expect(targetsOf(from, hero, call('mend', from))).toEqual([])
    expect(lineOf(from, call('mend', from), FRESH).text).toBe('Needs 4 Resolve.')
    expect(callsOf({ ...field, captain: makeCaptain(['gap'], { spoken: true }) })[0]).toMatchObject({ state: 'blocked', call: { reason: 'One command each round' } })
  })

  it('names the only one who fell, and else asks', () => {
    const from = { ...field, captain: makeCaptain(['notYet']) }
    expect(lineOf(from, call('notYet', from), FRESH).aim).toBe('late')
    const two = { ...from, units: [...from.units, makeUnit('later', 0, { hp: 0 })] }
    expect(lineOf(two, call('notYet', two), FRESH).aim).toBe('One who fell')
  })

  it('tells what a chain adds, but not for a plain attack', () => {
    const foe = makeUnit('foe', 1, { effects: { ...makeUnit('foe', 1).effects, chain: 2 } })
    const striker = makeUnit('hero', 0, { skills: [skill('knack')] })
    const from = { ...battle, units: [striker, foe], forecast: [row('attack', 'foe', 30), row('knack', 'foe', 60)] }
    const aimed = { ...FRESH, step: 'target' as const, target: 'foe' }
    expect(lineOf(from, card('knack', from, striker), aimed).text).toBe('about 60 damage, chain +24% and cracks Guard')
    expect(lineOf(from, card('attack', from, striker), aimed).text).toBe('about 30 damage')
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

  it('gives the word back to the Familiar after a command', () => {
    const own = run({ type: 'aim', card: 'signature', unit: 'hero', target: 'foe' }, { type: 'back' }, { type: 'arm', card: 'press', unit: 'hero' }, { type: 'done' })
    expect(own).toMatchObject({ card: 'attack', step: 'cards', armed: false, cardOf: { hero: 'signature' } })
    expect(deckReducer(own, { type: 'turn', unit: 'hero', usable: ['attack', 'signature'], queued: null }).card).toBe('signature')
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
