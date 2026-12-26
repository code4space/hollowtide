import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { BattleView, BossPhase, UnitView } from '@hollowtide/contracts'
import { dive, viewOf, type Dive } from '../../../../../tools/deep/fight'
import type { Frame } from '../../frame'
import { foesOf } from '../figure'
import { bossLayout, isBeside } from '../layout'
import { TEMPESTEEL } from '../tempesteel'
import { boltsOf } from '../tempesteel/bolts'
import { UP } from '../tempesteel/scene'
import { Storms } from '../tempesteel/Storms'
import type { Giant } from '../types'
import { at, sceneWith } from './fight'

const EEL: Dive = { id: 'tempesteel' }
const calm = viewOf(dive(EEL).state)
const [first, second, third] = calm.units.filter(({ side }) => side === 0)
const lead = foesOf(calm)[0]!

// Lightning over these places, with the eel at the end of the round
const under = (places: number[], turn = 0): BattleView => ({
  ...calm, order: [first!.id, second!.id, third!.id, lead.id], activeUnit: [first!.id, second!.id, third!.id, lead.id][turn]!,
  boss: { ...calm.boss!, sleeper: { ...calm.boss!.sleeper!, marks: places.map((place) => ({ icon: 'bolt', place, text: '' })) } },
})
const strikes = (battle: BattleView, target: string): Frame => ({ battle, message: '', duration: 1, action: { unit: lead.id, skillId: 'lightning', targets: [target], phase: 'strike' } as Frame['action'] })

describe('where the lightning is', () => {
  it('hangs over whoever has that turn, and counts the Guards to the eel', () => {
    expect(boltsOf(under([1]))).toEqual([{ place: 1, unit: second!.id, way: [third!.id, lead.id] }])
    expect(boltsOf(under([3]))).toEqual([{ place: 3, unit: lead.id, way: [] }])
  })

  it('knows no way to an eel that has had its turn', () => {
    const late = { ...under([2]), order: [lead.id, first!.id, second!.id, third!.id], activeUnit: first!.id }
    expect(boltsOf(late)).toEqual([{ place: 2, unit: second!.id, way: [] }])
  })

  it('is gone once it has struck, and only that one', () => {
    const battle = under([1, 2], 1)
    expect(boltsOf(battle, strikes(battle, second!.id)).map(({ place }) => place)).toEqual([2])
  })

  it('is gone altogether when it finds the eel', () => {
    const battle = under([2, 3], 2)
    expect(boltsOf(battle, strikes(battle, lead.id))).toEqual([])
  })

  it('never comes back in a real fight once it went down', () => {
    const { frames, events } = sceneWith(at(EEL), 'lightning')
    const struck = events.find((event) => event.t === 'move' && event.id === 'lightning') as { target: string }
    const from = frames.findIndex(({ action }) => action?.skillId === 'lightning' && action.phase === 'strike')
    const round = frames[from]!.battle.round
    const rest = frames.slice(from).filter(({ battle }) => battle.round === round)
    expect(rest.flatMap((frame) => boltsOf(frame.battle, frame).map(({ unit }) => unit))).not.toContain(struck.target)
  })

  it('shows one cloud for each bolt, and none over a fight that is over', () => {
    const cloudsOver = (battle: BattleView) => render(<Storms battle={battle} places={bossLayout(TEMPESTEEL, battle, 1440, 640)} scale={3} wide still={false} />).queryAllByTestId('storm').map(({ dataset }) => dataset.unit)
    expect(cloudsOver(under([1, 2]))).toEqual([second!.id, third!.id])
    document.body.replaceChildren()
    expect(cloudsOver({ ...under([1]), winner: 0 })).toEqual([])
  })
})

describe('when its own lightning finds it', () => {
  const { frames, events } = sceneWith(at(EEL), 'answered')
  const falls = frames.filter(({ boss }) => boss?.moment === 'falls')

  it('is struck, falls out of the sky and stays down', () => {
    expect(events.some((event) => event.t === 'answered' && event.id === 'lightning')).toBe(true)
    expect(falls.map(({ boss }) => boss!.poses![lead.id])).toEqual(['struck', 'drop', 'daze'])
    expect(falls.at(-1)).toMatchObject({ sound: 'tempestPiano', callout: { kind: 'answered' } })
  })

  it('never stands up again between the fall and the broken Guard', () => {
    const next = frames[frames.indexOf(falls.at(-1)!) + 1]!
    expect(next.callout?.kind).toBe('break')
    expect(foesOf(next.battle)[0]!.broken).toBe(true)
  })
})

it('lies on the ground whenever it cannot hold itself up', () => {
  const eel = TEMPESTEEL.figures[0] as Giant
  const looks = (unit: Partial<UnitView>, phase: BossPhase) => {
    const look = { battle: calm, unit: { ...lead, ...unit }, wide: true, phase, asleep: false }
    return [eel.rest(look), eel.at?.(look)]
  }
  for (const phase of [2, 3] as const) {
    expect(looks({}, phase)).toEqual(['idle', [0, UP[phase]]])
    expect(looks({ broken: true }, phase)).toEqual(['daze', [0, 0]])
    expect(looks({ status: { kind: 'sleep' } as UnitView['status'] }, phase)).toEqual(['daze', [0, 0]])
  }
})

it('calls when lightning gathers, and hisses when somebody moves it on', () => {
  expect(TEMPESTEEL.hears!(under([]), under([1]))).toEqual([{ name: 'tempestCalls' }])
  expect(TEMPESTEEL.hears!(under([1]), under([2]))).toEqual([{ name: 'tempestMoves' }])
  expect(TEMPESTEEL.hears!(under([1, 2]), under([2]))).toEqual([])
})

describe.each([[1440, 640], [1920, 780], [768, 640], [375, 470], [812, 210]] as const)('on a stage of %i by %i', (width, height) => {
  it.each([1, 2, 3])('is larger than everybody else together in phase %i, and in nobody\'s way', (phase) => {
    const battle = viewOf(at(EEL, phase))
    const places = bossLayout(TEMPESTEEL, battle, width, height)
    const eel = places[lead.id]!.body
    for (const { id } of battle.units.filter(({ side }) => side === 0)) {
      const { x, y, w, h } = places[id]!.body
      expect(eel.w * eel.h).toBeGreaterThan(3 * w * h)
      if (isBeside({ width, height })) expect(eel.x + eel.w / 2).toBeGreaterThan(x + w)
      else expect(eel.y + eel.h / 2).toBeLessThan(y + h / 2)
    }
  })
})
