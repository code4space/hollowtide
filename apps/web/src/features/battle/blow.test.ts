import type { BattleEvent, QuirkView } from '@hollowtide/contracts'
import { describe, expect, it } from 'vitest'
import { makeBattle } from '../../test/fixtures'
import { blowOf } from './blow'
import { blowSounds } from './blowSounds'
import { buildFrames, openingFrames } from './timeline'

type Damage = Extract<BattleEvent, { t: 'damage' }>
const hit = (over: Partial<Damage> = {}): Damage => ({ t: 'damage', unit: 'foe', amount: 10, absorbed: 0, hp: 90, barrier: 0, effect: 'normal', crit: false, source: 'hit', ...over })
const move = (id = 'attack') => ({ t: 'move', unit: 'hero', id, name: id, target: 'foe', style: 'melee', element: 'tide' }) as const

describe('the weight of a blow', () => {
  it('follows the share of health, and what the blow was', () => {
    const hefts = [0.03, 0.15, 0.3, 0.5].map((share) => blowOf({ share }).heft)
    expect(hefts).toEqual(['graze', 'solid', 'heavy', 'crushing'])
    expect(blowOf({ share: 0.2, crit: true }).stop).toBeGreaterThan(blowOf({ share: 0.2 }).stop)
    expect(blowOf({ share: 0.1, resisted: true }).stop).toBeLessThan(blowOf({ share: 0.1 }).stop)
  })
  it('is nothing much when a barrier takes all of it', () => {
    expect(blowOf({ share: 0.6, crit: true, stopped: true }).heft).toBe('graze')
  })
  it('never hangs longer than the beat itself', () => {
    for (const share of [0, 0.1, 0.3, 0.9]) expect(blowOf({ share }).stop).toBeLessThan(blowOf({ share }).duration / 2)
  })
})

describe('the sound of a blow', () => {
  const struck = { heft: 'solid', element: 'tide', mass: 1, nth: 0, side: 1, stopped: false, resisted: false } as const
  it('has the element in it, unless that was no use or never got through', () => {
    const names = (over: Partial<Parameters<typeof blowSounds>[0]> = {}) => blowSounds({ ...struck, ...over }).map(({ name }) => name)
    expect(names()).toEqual(['blowSolid', 'strikeTide'])
    expect(names({ resisted: true })).toEqual(['blowSolid'])
    expect(names({ stopped: true })).toEqual(['ward'])
  })
  it('is deeper for large bodies and climbs with every further blow', () => {
    const pitch = (over: Partial<Parameters<typeof blowSounds>[0]>) => blowSounds({ ...struck, ...over })[0]!.pitch!
    expect(pitch({ mass: 1.4 })).toBeLessThan(pitch({ mass: 0.7 }))
    expect(pitch({ nth: 2 })).toBeGreaterThan(pitch({ nth: 1 }))
    expect(pitch({ nth: 40 })).toBeLessThan(1.6)
  })
})

describe('what belongs to a blow', () => {
  it('knocks chips off the Guard at the moment of contact', () => {
    const [frame] = buildFrames(makeBattle(), [move(), hit(), { t: 'guard', unit: 'foe', guard: 1 }]).slice(2)
    expect(frame!.effects).toContainEqual(expect.objectContaining({ kind: 'chips', to: ['foe'] }))
    expect(frame!.sounds!.map(({ name }) => name)).toContain('guardChip')
  })
  it('writes a chain on the number, and spends no time on it', () => {
    const frames = buildFrames(makeBattle(), [move(), hit(), { t: 'chain', unit: 'foe', links: 2, by: 'hero' }])
    expect(frames[2]!.popup).toMatchObject({ text: '10', chain: 2 })
    expect(frames[3]).toMatchObject({ duration: 0, battle: { units: expect.any(Array) } })
    expect(frames[3]!.popup).toBeUndefined()
    expect(frames[3]!.battle.units.find(({ id }) => id === 'foe')!.effects.chain).toBe(2)
  })
  it('gives a chain of one foe to that foe alone', () => {
    const frames = buildFrames(makeBattle(), [move(), hit(), hit({ unit: 'tank' }), { t: 'chain', unit: 'tank', links: 2, by: 'hero' }])
    expect(frames.flatMap(({ popup }) => (popup ? [popup.chain] : []))).toEqual([undefined, 2])
  })
  it('stops the clock for a break, longer than for any blow', () => {
    const [frame] = buildFrames(makeBattle(), [{ t: 'break', unit: 'foe' }])
    expect(frame!.stop).toBeGreaterThan(blowOf({ share: 1, crit: true }).stop)
  })
  it('sounds an alarm once, when one of yours can hardly stand', () => {
    const heard = buildFrames(makeBattle(), [hit({ unit: 'hero', hp: 20 }), hit({ unit: 'hero', hp: 10 })]).map(({ sounds }) => sounds!.some(({ name }) => name === 'lowHealth'))
    expect(heard).toEqual([true, false])
  })
})

describe('habits', () => {
  const quirk: QuirkView = { id: 'bodyguard', name: 'Bodyguard', text: 'Steps in', answer: 'Hit it hard', gauge: null, now: 'Ready to step in', awake: true }
  it('puts whoever steps in in front, until the move is over', () => {
    const frames = buildFrames(makeBattle(), [move(), { t: 'quirk', unit: 'tank', deed: 'steps', text: 'Steps in front', quirk, other: 'foe' }, hit({ unit: 'tank' }), { t: 'turn', unit: 'foe' }])
    expect(frames.map(({ guards }) => guards?.unit)).toEqual([undefined, undefined, 'tank', 'tank', undefined])
    expect(frames[2]).toMatchObject({ habit: { unit: 'tank', name: 'Bodyguard' }, message: expect.stringContaining('Steps in front') })
    expect(frames[2]!.battle.units.find(({ id }) => id === 'tank')!.quirk).toEqual(quirk)
  })
  it('are introduced once, with their answer, before the first move', () => {
    const battle = makeBattle()
    expect(openingFrames(battle).some(({ habit }) => habit)).toBe(false)
    const known = { ...battle, units: battle.units.map((unit) => (unit.id === 'foe' ? { ...unit, quirk } : unit)) }
    expect(openingFrames(known).filter(({ habit }) => habit)).toMatchObject([{ habit: { unit: 'foe', text: 'Hit it hard' } }])
  })
})
