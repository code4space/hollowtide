import { describe, expect, it } from 'vitest'
import { makeBattle } from '../../test/fixtures'
import { ultimateBeats as scoreOf } from '../../audio/AudioManager'
import { ultimateReady, targetableEnemies } from './commands'
import { sceneOf } from './fx/show/scenes'
import { applyEvent, buildFrames } from './timeline'

const unit = (battle: ReturnType<typeof makeBattle>, id: string) => battle.units.find((item) => item.id === id)!

it('counts the weather down with every round and explains the tide once', () => {
  const weather = { id: 'springTide' as const, name: 'Spring Tide', description: '', elements: ['tide', 'frost'] as ['tide', 'frost'], roundsLeft: 3 }
  const frames = buildFrames(makeBattle({ weather }), [{ t: 'round', round: 8 }, { t: 'pressure', percent: 12 }, { t: 'round', round: 9 }, { t: 'pressure', percent: 24 }])
  expect(frames.map(({ battle }) => battle.weather?.roundsLeft)).toEqual([2, 2, 1, 1])
  expect(frames.map(({ callout }) => callout?.kind)).toEqual(['plain', 'tide', 'plain', undefined])
})

describe('buildFrames', () => {
  it('accumulates state frame by frame without mutating the start', () => {
    const start = makeBattle()
    const frames = buildFrames(start, [
      { t: 'damage', unit: 'foe', amount: 30, absorbed: 0, hp: 70, barrier: 0, effect: 'weak', crit: true, source: 'hit' },
      { t: 'guard', unit: 'foe', guard: 1 },
      { t: 'break', unit: 'foe' },
      { t: 'faint', unit: 'foe' },
    ])
    expect(frames.map((frame) => unit(frame.battle, 'foe').hp)).toEqual([70, 70, 70, 0])
    expect(unit(frames[2]!.battle, 'foe').broken).toBe(true)
    expect(unit(start, 'foe').hp).toBe(100)
  })

  it.each(['normal', 'weak', 'resist'] as const)('tones %s damage', (effect) => {
    const [frame] = buildFrames(makeBattle(), [
      { t: 'damage', unit: 'foe', amount: 5, absorbed: 0, hp: 95, barrier: 0, effect, crit: false, source: 'hit' },
    ])
    expect(frame!.popup?.tone).toBe(effect)
    expect(frame!.sound).toBe(effect === 'normal' ? undefined : effect)
    expect(frame!.sounds!.map(({ name }) => name)).toEqual([effect === 'weak' ? 'blowSolid' : 'blowGraze'])
  })

  it('describes turns, misses, heals and the end', () => {
    const frames = buildFrames(makeBattle(), [
      { t: 'turn', unit: 'foe' },
      { t: 'miss', unit: 'hero' },
      { t: 'heal', unit: 'hero', amount: 10, hp: 100 },
      { t: 'momentum', side: 0, value: 100 },
      { t: 'end', winner: 0 },
    ])
    expect(frames[0]!.battle.activeUnit).toBe('foe')
    expect(frames[0]!.callout).toBeUndefined()
    expect(frames[1]!.popup?.text).toBe('Miss')
    expect(frames[2]!.popup).toMatchObject({ text: '+10', tone: 'heal' })
    expect(frames[3]!.battle.momentum).toEqual([100, 20])
    expect(frames[4]!.battle.winner).toBe(0)
  })

  it('announces the boss rule and keeps its countdown current', () => {
    const boss = { name: 'Tolling Bell', rule: 'Hits everyone', phase: 1 as const, notice: 'The bell tolls next round', gauge: null, omen: null, sleeper: null }
    const [count, toll] = buildFrames(makeBattle(), [{ t: 'boss', text: '', boss }, { t: 'boss', text: 'The bell tolls.', boss: { ...boss, phase: 2 } }])
    expect(count).toMatchObject({ message: '', battle: { boss } })
    expect(toll).toMatchObject({ callout: { kind: 'shift', text: 'The bell tolls.' }, battle: { boss: { phase: 2 } } })
  })

  it('tracks conditions until they wear off', () => {
    const gained = applyEvent(makeBattle(), { t: 'condition', unit: 'foe', id: 'defDown', turns: 2 })
    expect(unit(gained, 'foe').conditions).toMatchObject([{ id: 'defDown', turns: 2, good: false }])
    expect(unit(applyEvent(gained, { t: 'conditionEnd', unit: 'foe', id: 'defDown' }), 'foe').conditions).toEqual([])
  })

  it('shows what glass and threads caught, and hands it back', () => {
    const [glass, threads, back] = buildFrames(makeBattle(), [
      { t: 'caught', unit: 'hero', by: 'pal', how: 'glass', amount: 12, left: 30 },
      { t: 'caught', unit: 'hero', by: 'pal', how: 'threads', amount: 7, left: 7 },
      { t: 'heal', unit: 'hero', amount: 7, hp: 97, by: 'pal', via: 'threads' },
    ])
    expect(glass!.popup).toMatchObject({ unit: 'pal', text: '12', tone: 'barrier', label: 'Caught' })
    expect(threads!.popup).toMatchObject({ unit: 'hero', text: '7' })
    expect(back!.popup).toMatchObject({ text: '+7', tone: 'heal', label: 'Threads' })
  })

  it('tips somebody over and back up, without a faint', () => {
    const frames = buildFrames(makeBattle(), [
      { t: 'tip', unit: 'foe', up: false, hp: 1 },
      { t: 'condition', unit: 'foe', id: 'tipped', turns: 0 },
      { t: 'tip', unit: 'foe', up: true, hp: 26 },
      { t: 'conditionEnd', unit: 'foe', id: 'tipped' },
    ])
    expect(frames.map(({ battle }) => unit(battle, 'foe').hp)).toEqual([1, 1, 26, 26])
    expect(unit(frames[1]!.battle, 'foe').conditions).toMatchObject([{ id: 'tipped', good: false }])
    expect(unit(frames[3]!.battle, 'foe').conditions).toEqual([])
  })

  it('tracks status, barrier and effects', () => {
    let battle = makeBattle()
    battle = applyEvent(battle, { t: 'status', unit: 'foe', kind: 'burn', turns: 2 })
    battle = applyEvent(battle, { t: 'barrier', unit: 'foe', amount: 15, barrier: 15 })
    battle = applyEvent(battle, { t: 'effect', unit: 'foe', name: 'taunt' })
    expect(unit(battle, 'foe')).toMatchObject({ status: { kind: 'burn' }, barrier: 15 })
    expect(targetableEnemies(battle).map((item) => item.id)).toEqual(['foe'])
    expect(unit(applyEvent(battle, { t: 'cured', unit: 'foe', kind: 'burn' }), 'foe').status).toBeNull()
  })
})

describe('staging', () => {
  const hit = (id: string, hp: number) =>
    ({ t: 'damage', unit: id, amount: 10, absorbed: 0, hp, barrier: 0, effect: 'normal', crit: false, source: 'hit' }) as const

  it('winds up, strikes, then keeps the attacker forward for the impact', () => {
    const frames = buildFrames(makeBattle(), [
      { t: 'move', unit: 'hero', id: 'attack', name: 'Attack', target: 'foe', style: 'melee', element: 'ember' },
      hit('foe', 90),
      { t: 'turn', unit: 'foe' },
    ])
    expect(frames.map((frame) => frame.action?.phase)).toEqual(['ready', 'strike', 'impact', undefined])
    expect(frames[2]).toMatchObject({ hurt: 'foe', effects: [{ kind: 'impact', to: ['foe'], from: 'hero', element: 'ember' }] })
    expect(frames.at(-1)!.duration).toBe(0)
  })

  it('sweeps an area move over everyone it reaches, overlapping the hits', () => {
    const [, strike, first, , second] = buildFrames(makeBattle(), [
      { t: 'move', unit: 'hero', id: 'wave', name: 'Wave', target: null, style: 'area', element: 'tide' },
      hit('foe', 90),
      { t: 'guard', unit: 'foe', guard: 1 },
      hit('tank', 90),
    ])
    expect(strike!.effects).toMatchObject([{ kind: 'wave', to: ['foe', 'tank'] }])
    expect(first!.duration).toBeLessThan(second!.duration)
  })

  it('cuts in for an ultimate and shatters a spent barrier', () => {
    const frames = buildFrames(makeBattle(), [
      { t: 'move', unit: 'hero', id: 'nova', name: 'Nova', target: 'foe', style: 'ultimate', element: 'ember' },
      { ...hit('foe', 95), absorbed: 5 },
    ])
    expect(frames[0]!.cutIn).toBe(true)
    expect(frames.map(({ show }) => show?.phase)).toEqual(['rise', 'strike', 'hit'])
    expect(frames[2]!.effects?.map((effect) => effect.kind)).toEqual(['impact', 'shatter'])
  })

  it('adds up many blows of one move, and starts over with the next', () => {
    const move = (id: string) => ({ t: 'move', unit: 'hero', id, name: id, target: 'foe', style: 'ultimate', element: 'ember' }) as const
    const frames = buildFrames(makeBattle(), [move('one'), hit('foe', 90), hit('foe', 80), hit('tank', 90), hit('foe', 70), move('two'), hit('foe', 60)])
    const landed = frames.filter(({ show }) => show?.phase === 'hit')
    expect(landed.map(({ tally }) => tally)).toEqual([undefined, { unit: 'foe', hits: 2, total: 20 }, undefined, { unit: 'foe', hits: 3, total: 30 }, undefined])
    expect(landed.map(({ show }) => show?.count)).toEqual([1, 2, 3, 4, 1])
    expect(landed[0]!.duration).toBeLessThan(landed[3]!.duration)
  })

  const called = (id: string) => ({ t: 'move', unit: 'hero', id, name: id, target: 'foe', style: 'ultimate', element: 'frost' }) as const
  const word = (id: string) => ({ t: 'status', unit: id, kind: 'chill', turns: 2 }) as const
  const untilHit = (frames: ReturnType<typeof buildFrames>, count = 1) => frames.slice(0, frames.findIndex(({ show }) => show?.phase === 'hit' && show.count === count)).reduce((sum, { duration }) => sum + duration, 0)

  it('lands the first blow of an ultimate on its beat, however much is told before', () => {
    const { rise, strike, lead = 0 } = sceneOf('oneLongBrrr')
    expect(lead).toBeGreaterThan(0)
    for (const words of [[], [word('foe')], [word('foe'), word('tank'), { t: 'momentum', side: 0, value: 0 } as const]]) {
      const frames = buildFrames(makeBattle(), [called('oneLongBrrr'), ...words, hit('foe', 90)])
      expect(untilHit(frames)).toBeCloseTo(rise + strike + lead)
      expect(frames[0]!.score!.blowAt).toBe(rise + strike + lead)
    }
  })

  it('lets no word between two blows hold up the music', () => {
    const [first, second] = scoreOf('throwItAgain').blows as [number, number]
    const frames = buildFrames(makeBattle(), [called('throwItAgain'), hit('foe', 90), word('foe'), hit('tank', 90)])
    expect(untilHit(frames, 2) - untilHit(frames)).toBeCloseTo((second - first) * 1000, -1)
    // The last one has all the time it needs
    expect(buildFrames(makeBattle(), [called('throwItAgain'), hit('foe', 90), word('foe')]).at(-1)!.duration).toBeGreaterThan(0)
  })

  it('calls a debt repaid, and a shared wound shared', () => {
    const labels = ['asItShouldHaveGone', 'nova'].map((id) => buildFrames(makeBattle(), [called(id), { ...hit('foe', 90), source: 'link' }]).at(-1)!.popup?.label)
    expect(labels).toEqual(['Repaid', 'Shared'])
  })

  it('shows what an ultimate left for later as a picture of its own', () => {
    const frames = buildFrames(makeBattle(), [{ ...called('smokeBreak'), style: 'area', target: null }, hit('foe', 90), hit('tank', 90)])
    expect(frames.flatMap(({ show }) => (show ? [show.phase] : []))).toEqual(['sketch'])
    expect(frames.some(({ cutIn }) => cutIn)).toBe(false)
  })

  it('keeps the light low while an ultimate still works, and only then', () => {
    const frames = buildFrames(makeBattle(), [
      { t: 'move', unit: 'hero', id: 'nova', name: 'Nova', target: 'foe', style: 'ultimate', element: 'ember' },
      hit('foe', 90), { t: 'heal', unit: 'hero', amount: 10, hp: 100 }, { t: 'turn', unit: 'foe' },
    ])
    expect(frames.map(({ cinema }) => cinema !== undefined)).toEqual([true, true, true, true, false])
  })

  it('lets everyone fall in their own way, and stops the clock for the blow that decides it', () => {
    const start = makeBattle()
    const foes = start.units.filter(({ side }) => side === 1).map(({ id }) => id)
    const frames = buildFrames(start, foes.flatMap((id) => [hit(id, 0), { t: 'faint', unit: id } as const]))
    const blows = frames.filter(({ hurt }) => hurt)
    expect(blows.map(({ finale }) => Boolean(finale))).toEqual(foes.map((_, i) => i === foes.length - 1))
    const falls = frames.filter(({ fall }) => fall)
    expect(falls.map(({ fall }) => fall!.unit)).toEqual(foes)
    expect(falls.at(-1)!.camera?.on).toEqual([foes.at(-1)])
    expect(falls[0]!.camera!.zoom).toBeLessThan(falls.at(-1)!.camera!.zoom)
  })

  it.each(['melee', 'ranged', 'area'] as const)('plays a full %s enemy round in under 4 seconds', (style) => {
    const round = ['foe', 'tank', 'foe'].flatMap((id) => [
      { t: 'turn', unit: id } as const,
      { t: 'move', unit: id, id: 'attack', name: 'Attack', target: 'hero', style, element: 'ember' } as const,
      { t: 'momentum', side: 1, value: 25 } as const,
      hit('hero', 90),
      { t: 'guard', unit: 'hero', guard: 1 } as const,
    ])
    const total = buildFrames(makeBattle(), [...round, { t: 'turn', unit: 'hero' }]).reduce((sum, frame) => sum + frame.duration, 0)
    expect(total).toBeLessThan(4000)
  })
})

describe('commands', () => {
  it('unlocks the ultimate at 100 momentum', () => {
    expect(ultimateReady(makeBattle({ momentum: [99, 100] }))).toBe(false)
    expect(ultimateReady(makeBattle({ momentum: [100, 0] }))).toBe(true)
  })
})
