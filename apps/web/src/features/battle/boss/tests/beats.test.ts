import { beforeEach, describe, expect, it } from 'vitest'
import type { BattleEvent } from '@hollowtide/contracts'
import { applyAction } from '../../../../../../api/src/engine/battle'
import { dive, viewOf, type Fight } from '../../../../../tools/deep/fight'
import { buildFrames, openingFrames } from '../../timeline'
import { foesOf } from '../figure'
import { rememberSleeper } from '../known'
import { at, HARROW, sceneWith } from './fight'

const lengthOf = (frames: { duration: number }[]) => frames.reduce((sum, { duration }) => sum + duration, 0)
const momentsOf = (frames: { boss?: { moment?: string } }[]) => [...new Set(frames.flatMap(({ boss }) => boss?.moment ?? []))]

describe('the entrance', () => {
  beforeEach(() => localStorage.clear())

  it('is whole the first time, and short for those who know it', () => {
    const battle = viewOf(dive(HARROW).state)
    const first = openingFrames(battle)
    rememberSleeper('harrowhull')
    const second = openingFrames(battle)
    expect(lengthOf(second)).toBeLessThan(lengthOf(first) / 2)
    for (const frames of [first, second]) expect(frames.filter(({ boss }) => boss?.card)).toHaveLength(1)
    expect(first.at(-1)?.boss?.card).toMatchObject({ title: 'Harrowhull', text: 'Under the Keel' })
  })
})

describe('a raised blow', () => {
  it('is announced with its own sound, and nothing else in the way', () => {
    const { frames } = sceneWith(at(HARROW), 'tell')
    const told = frames.find(({ sound }) => sound === 'harrowAnchorUp')
    expect(told?.callout).toBeUndefined()
    expect(told?.duration).toBeGreaterThan(900)
  })

  it('sticks in the sand once it is answered', () => {
    const { frames, events } = sceneWith(at(HARROW), 'answered')
    expect(events.some(({ t }) => t === 'answered')).toBe(true)
    const drops = frames.filter(({ action, boss }) => action?.skillId === 'anchorDrop' && boss?.answered !== undefined)
    expect(drops.map(({ boss }) => boss!.answered)).toEqual([true, true])
    expect(drops.map(({ sound }) => sound)).not.toContain('harrowAnchorFalls')
    expect(frames.find(({ callout }) => callout?.kind === 'answered')?.sound).toBe('harrowAnchorSticks')
  })

  it('is heard with a plain sign when nobody has staged it', () => {
    const state = dive({ id: 'fugurnace' }).state
    const events: BattleEvent[] = [{ t: 'answered', unit: 'b0', id: 'whatever', text: 'Nothing comes of it.' }]
    expect(buildFrames(viewOf(state), events)[0]!.sound).toBe('sleeperAnswered')
  })
})

describe('a new phase', () => {
  it.each([[2, 'All Hands', 'II'], [3, 'The Water Comes Back', 'III']] as const)('turns to %i with its name', (phase, title, over) => {
    const { frames, to } = sceneWith(at(HARROW, phase - 1), 'phase')
    const turning = frames.filter(({ boss }) => boss?.moment === 'gathers' || boss?.moment === 'turns')
    expect(turning.map(({ battle }) => battle.boss!.phase)).toEqual([phase - 1, phase])
    expect(turning[1]!.boss!.card).toMatchObject({ over, title })
    expect(to.boss!.phase).toBe(phase)
  })
})

function lastBlow(phase = 3): Fight {
  const state = structuredClone(at(HARROW, phase))
  const lead = state.units.find(({ side }) => side === 1)!
  Object.assign(lead, { hp: 1, barrier: 0, guard: 0, conditions: [] })
  return state
}
describe('the end', () => {
  it('reels, sinks and sleeps, in this order and nothing in between', () => {
    const { frames, to } = sceneWith(lastBlow(), 'end')
    expect(to.winner).toBe(0)
    expect(momentsOf(frames)).toEqual(['reels', 'sinks', 'sleeps'])
    const down = frames.filter(({ boss }) => boss?.moment === 'sinks' || boss?.moment === 'sleeps')
    expect(down.map(({ sound, boss }) => sound ?? boss?.cry)).toEqual(['harrowSleeps', 'sleepy'])
    // Nobody topples like a small one
    expect(frames.some(({ fall }) => fall)).toBe(false)
  })

  it('gloats over a team that is down', () => {
    const state = structuredClone(at(HARROW, 3))
    for (const unit of state.units) if (unit.side === 0) unit.hp = 1
    const { frames } = sceneWith(state, 'lost')
    expect(momentsOf(frames)).toContain('gloats')
    expect(frames.at(-1)!.battle.winner).toBe(1)
  })
})

it('plays every round of a whole fight without a stray frame', () => {
  let state = dive(HARROW).state
  for (let i = 0; i < 60 && state.winner === null; i++) {
    const from = viewOf(state)
    const { state: after, events } = applyAction(state, 0, { type: 'attack', target: foesOf(from).find(({ hp }) => hp > 0)!.id } as never)
    const frames = buildFrames(from, events, viewOf(after))
    for (const { duration } of frames) expect(Number.isFinite(duration)).toBe(true)
    expect(frames.at(-1)!.battle.units.map(({ hp }) => hp)).toEqual(viewOf(after).units.map(({ hp }) => hp))
    state = after
  }
})

describe('a phase that turns while something is Broken', () => {
  const [lead, anchor] = foesOf(viewOf(at(HARROW)))
  const posesIn = (frames: ReturnType<typeof buildFrames>, moment: string) => frames.find(({ boss }) => boss?.moment === moment)!.boss!.poses!
  const turning = (patch: (state: Fight) => void) => {
    const state = structuredClone(at(HARROW))
    patch(state)
    const from = viewOf(state)
    const boss = { ...from.boss!, phase: 2 as const }
    return buildFrames(from, [{ t: 'phase', unit: lead!.id, phase: 2, name: 'All Hands', text: 'It lets go.', boss }], { ...from, boss })
  }
  const unitIn = (state: Fight, id: string) => state.units.find((unit) => unit.id === id)!

  it('leaves the great one on the ground', () => {
    const frames = turning((state) => Object.assign(unitIn(state, lead!.id), { broken: true, guard: 0 }))
    for (const moment of ['gathers', 'turns']) expect(posesIn(frames, moment)[lead!.id]).toBeUndefined()
    expect(posesIn(frames, 'turns')[anchor!.id]).toBe('raised')
    expect(foesOf(frames.at(-1)!.battle)[0]!.broken).toBe(true)
  })

  it('does not raise an arm that is down', () => {
    const frames = turning((state) => Object.assign(unitIn(state, anchor!.id), { hp: 0, fainted: true }))
    expect(posesIn(frames, 'turns')[anchor!.id]).toBeUndefined()
    expect(posesIn(frames, 'turns')[lead!.id]).toBe('roar')
  })
})
