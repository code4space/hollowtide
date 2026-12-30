import { describe, expect, it } from 'vitest'
import type { BattleEvent, BattleView } from '@hollowtide/contracts'
import type { Dive } from '../../../../../tools/deep/fight'
import { mended, toTell, viewOf } from '../../../../../tools/deep/fight'
import { applyAction } from '../../../../../../api/src/engine/battle'
import type { Frame } from '../../frame'
import { buildFrames } from '../../timeline'
import { foesOf } from '../figure'
import { STORM } from '../fugurnace/body'
import { breathOf, bubbled } from '../fugurnace/breath'
import { bossLayout } from '../layout'
import { showOf } from '../registry'
import { at, sceneWith } from './fight'

const FURNACE: Dive = { id: 'fugurnace' }
const breathing = () => viewOf(toTell(at(FURNACE), STORM))
const leadOf = (battle: BattleView) => foesOf(battle)[0]!
const lengthOf = (frames: Frame[]) => frames.reduce((sum, { duration }) => sum + duration, 0)

describe('the breath of Fugurnace', () => {
  it('is nowhere to be seen while it is shut', () => {
    const shut = viewOf(at(FURNACE))
    expect(breathOf(shut, leadOf(shut))).toBeNull()
  })

  it('glows hotter the more it has taken', () => {
    const battle = breathing()
    const max = battle.boss!.gauge!.max
    const heats = [0, 0.4, 0.7].map((share) => breathOf({ ...battle, boss: { ...battle.boss!, gauge: { label: '', max, value: max * share } } }, leadOf(battle))!.heat)
    expect(heats).toEqual(['r', 'y', 'n'])
  })

  it('counts a blow in the very picture it lands in', () => {
    const state = mended(toTell(at(FURNACE), STORM))
    const from = viewOf(state)
    const { state: next, events } = applyAction(state, 0, { type: 'attack', target: leadOf(from).id })
    const frames = buildFrames(from, events, viewOf(next))
    const lands = frames.find(({ popup, action }) => action?.phase === 'impact' && popup?.unit === leadOf(from).id)!
    expect(lands.battle.boss!.gauge!.value).toBeGreaterThan(from.boss!.gauge!.value)
  })
})

const burstsOf = (frames: Frame[]) => frames.filter(({ boss }) => boss?.moment === 'falls')

describe('the burst', () => {
  const { frames } = sceneWith(toTell(at(FURNACE), STORM), 'answered')
  const bursts = burstsOf(frames)

  it('is taut, then gone, then flat on the ground', () => {
    expect(bursts.map(({ boss }) => boss!.poses!.b0)).toEqual(['taut', 'gone', 'flop'])
    expect(bursts.map(({ sound }) => sound)).toEqual(['furnaceTaut', 'furnacePop', 'furnaceThump'])
    expect(lengthOf(bursts)).toBeLessThan(3200)
  })

  it('says so only once it lies there', () => {
    expect(bursts.map(({ callout }) => callout?.kind)).toEqual([undefined, undefined, 'answered'])
  })

  it('takes the warning down with the first bang', () => {
    for (const { battle } of bursts) {
      expect(battle.boss).toMatchObject({ gauge: null, omen: null, notice: 'It has no breath left. Now!' })
      expect(leadOf(battle).intent).toBeNull()
    }
  })
})

// Its Guard gives way in the middle of a breath, long before it took enough
describe('a broken Guard', () => {
  const from = breathing()
  const lead = leadOf(from).id
  const text = 'It goes off like a cork'
  const spent = { ...from.boss!, gauge: null, omen: null, notice: 'It has no breath left. Now!' }
  const events: BattleEvent[] = [{ t: 'guard', unit: lead, guard: 0 }, { t: 'break', unit: lead }, { t: 'stage', boss: spent }, { t: 'boss', text, boss: spent }]
  const frames = buildFrames(from, events, from)
  const bursts = burstsOf(frames)

  it('lets the cork fly just the same', () => {
    expect(bursts.map(({ boss }) => boss!.poses!.b0)).toEqual(['taut', 'gone', 'flop'])
    expect(bursts.map(({ callout }) => callout?.kind)).toEqual([undefined, undefined, 'break'])
  })

  it('says it while the giant lies there', () => {
    expect(frames.findIndex(({ callout }) => callout?.text === text)).toBeGreaterThan(frames.indexOf(bursts[2]!))
  })

  it('stays plain while it holds no breath', () => {
    const shut = viewOf(at(FURNACE))
    expect(burstsOf(buildFrames(shut, events, shut))).toEqual([])
  })

  it('bursts only once when it had taken enough', () => {
    const { frames: all } = sceneWith(toTell(at(FURNACE), STORM), 'answered')
    expect(burstsOf(all).filter(({ boss }) => boss!.step === 0)).toHaveLength(1)
  })
})

describe('the glass bubble', () => {
  const blown = sceneWith(at(FURNACE, 2), 'blowBubble')
  const friendOf = (battle: BattleView) => battle.units.find(({ id }) => id === bubbled(battle))!

  it('closes round the one it was blown at', () => {
    const target = blown.events.find((event) => event.t === 'move' && event.id === 'blowBubble') as { target: string }
    const closes = blown.frames.find(({ sound }) => sound === 'furnaceCloses')!
    expect(closes.boss!.poses).toMatchObject({ b1: 'rise' })
    expect(bubbled(closes.battle)).toBe(target.target)
  })

  it('asks nobody to break it once it is broken, and splinters where it was', () => {
    const { frames } = sceneWith(blown.after, 'conditionEnd')
    const falls = frames.find(({ boss }) => boss?.poses?.b1 === 'down')!
    expect(falls.battle.boss!.notice).not.toContain('is in the bubble')
    expect(bubbled(falls.battle)).toBe(friendOf(blown.to).id)
  })

  it.each([[1440, 640], [812, 300], [375, 560]])('has its plate clear of all others at %i wide', (width, height) => {
    const places = bossLayout(showOf(blown.to)!, blown.to, width, height)
    const [plate, own] = [places.b1!.plate, places[friendOf(blown.to).id]!.plate]
    if (width < 700) return expect(plate.w).toBe(0)
    if (plate.above !== undefined) return expect(plate).toMatchObject({ x: own.x, w: own.w })
    for (const { id } of blown.to.units.filter(({ side }) => side === 0)) expect(plate.x).toBeGreaterThanOrEqual(places[id]!.plate.x + places[id]!.plate.w)
  })
})
