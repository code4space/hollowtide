import { describe, expect, it } from 'vitest'
import type { BattleView, BossMark } from '@hollowtide/contracts'
import { dive, toTell, viewOf } from '../../../../../tools/deep/fight'
import { applyEvent, buildFrames } from '../../timeline'
import { foesOf } from '../figure'
import { markAt, marksOn, ownMarks } from '../marks'
import { guardsNow, tellOf, turnsUntil } from '../tell'
import { at, HARROW, sceneWith } from './fight'

const raised = viewOf(toTell(dive(HARROW).state, 'anchorDrop'))

describe('what is coming', () => {
  it('names the blow, whom it is for, what helps, and when', () => {
    const tell = tellOf(raised)!
    expect(tell).toMatchObject({ id: 'anchorDrop', name: 'Anchor Drop', rounds: null })
    expect(tell.target?.side).toBe(0)
    expect(tell.answer).toMatch(/Guards/)
    expect(tell.turns).toBeGreaterThan(0)
  })

  it('counts the turns before it, and never the one it is on', () => {
    const fight = { ...raised, order: ['a', 'b', 'c'], nextOrder: ['c', 'a', 'b'], activeUnit: 'a' }
    expect(turnsUntil(fight, 'b')).toBe(1)
    expect(turnsUntil(fight, 'c')).toBe(2)
    expect(turnsUntil({ ...fight, activeUnit: 'b' }, 'a')).toBe(3)
    expect(turnsUntil(fight, 'nobody')).toBeNull()
  })

  it('tells the marked one to Guard, and nobody else', () => {
    const { id } = tellOf(raised)!.target!
    const other = raised.units.find((unit) => unit.side === 0 && unit.id !== id)!
    expect(guardsNow({ ...raised, activeUnit: id })).toBe(true)
    expect(guardsNow({ ...raised, activeUnit: other.id })).toBe(false)
  })

  it('also counts what comes by the clock, in rounds', () => {
    const calm = viewOf(dive({ id: 'horologgerhead' }).state)
    const omen = { name: 'The Twelfth Stroke', text: 'Time is up.', target: null, roundsLeft: 4 }
    const quiet: BattleView = { ...calm, units: calm.units.map((unit) => ({ ...unit, intent: null })), boss: { ...calm.boss!, omen } }
    expect(tellOf(quiet)).toMatchObject({ name: 'The Twelfth Stroke', rounds: 4, turns: null })
  })
})

describe('marks', () => {
  const marks: BossMark[] = [{ icon: 'anchor', text: 'Marked', unit: 'a0' }, { icon: 'bolt', text: 'Lightning', place: 2 }, { icon: 'lamp', text: 'Two lamps' }]
  const fight = { ...raised, boss: { ...raised.boss!, sleeper: { ...raised.boss!.sleeper!, marks } } }

  it('hang where they belong: on somebody, in the turn strip, or on the Sleeper', () => {
    expect(marksOn(fight, 'a0').map(({ icon }) => icon)).toEqual(['anchor'])
    expect(markAt(fight, 2)?.icon).toBe('bolt')
    expect(markAt(fight, 1)).toBeUndefined()
    expect(ownMarks(fight, 'b0').map(({ icon }) => icon)).toEqual(['lamp'])
  })
})

describe('what the browser remembers between two events', () => {
  it('forgets every raised blow when the phase turns', () => {
    const { events, from } = sceneWith(at(HARROW), 'phase')
    const until = events.slice(0, events.findIndex(({ t }) => t === 'phase') + 1)
    const after = until.reduce((now, event) => applyEvent(now, event), from)
    expect(after.boss!.phase).toBe(2)
    expect(foesOf(after).every(({ intent }) => !intent?.raised)).toBe(true)
  })

  it('lets a part come onto the field as somebody else', () => {
    const absent = { ...raised, units: raised.units.map((unit) => (unit === foesOf(raised)[1] ? { ...unit, away: true as const } : unit)) }
    const part = foesOf(absent)[1]!
    const after = applyEvent(absent, { t: 'arrive', unit: part.id, name: 'Dream of Dewmote', sprite: 'dewmote', elements: ['tide'], hp: 90, maxHp: 90, guard: 3 })
    const there = after.units.find(({ id }) => id === part.id)!
    expect(there).toMatchObject({ name: 'Dream of Dewmote', sprite: 'dewmote', hp: 90, guard: 3 })
    expect(there.away).toBeUndefined()
  })

  it('lifts the fallen when time turns back', () => {
    const [first, second] = raised.units
    const down = { ...raised, units: raised.units.map((unit) => (unit === first ? { ...unit, hp: 0 } : unit)) }
    const [frame] = buildFrames(down, [{ t: 'rewind', units: [{ unit: first!.id, hp: 77 }, { unit: second!.id, hp: 12 }] }])
    expect(frame!.battle.units.slice(0, 2).map(({ hp }) => hp)).toEqual([77, 12])
  })
})
