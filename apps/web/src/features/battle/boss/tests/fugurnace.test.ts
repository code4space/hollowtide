import { describe, expect, it } from 'vitest'
import type { BattleEvent, BattleView } from '@hollowtide/contracts'
import type { Dive } from '../../../../../tools/deep/fight'
import { toTell, viewOf } from '../../../../../tools/deep/fight'
import type { Frame } from '../../frame'
import { buildFrames } from '../../timeline'
import { foesOf } from '../figure'
import { STORM } from '../fugurnace/body'
import { breathOf, bubbled, follows } from '../fugurnace/breath'
import { bossLayout } from '../layout'
import { showOf } from '../registry'
import { at, sceneWith } from './fight'

const FURNACE: Dive = { id: 'fugurnace' }
const breathing = () => viewOf(toTell(at(FURNACE), STORM))
const leadOf = (battle: BattleView) => foesOf(battle)[0]!
const lengthOf = (frames: Frame[]) => frames.reduce((sum, { duration }) => sum + duration, 0)

describe('the breath of Fugurnace', () => {
  const battle = breathing()
  const hit = (amount: number): BattleEvent => ({ t: 'damage', unit: leadOf(battle).id, amount, hp: 1 }) as BattleEvent
  const max = battle.boss!.gauge!.max

  it('is nowhere to be seen while it is shut', () => {
    const shut = viewOf(at(FURNACE))
    expect(breathOf(shut, leadOf(shut))).toBeNull()
  })

  it('glows hotter with every blow, before the server sends the whole picture', () => {
    const heats = [0, 0.4, 0.7].map((share) => {
      const after = follows(battle, hit(Math.ceil(max * share)))
      return breathOf(after, leadOf(after))!.heat
    })
    expect(heats).toEqual(['r', 'y', 'n'])
  })

  it('never shows more than it takes to burst', () => {
    expect(follows(battle, hit(max * 9)).boss!.gauge!.value).toBe(max)
  })

  it('leaves the gauge alone when somebody else is hit', () => {
    const [friend] = battle.units
    expect(follows(battle, { ...hit(50), unit: friend!.id } as BattleEvent)).toBe(battle)
  })
})

describe('the burst', () => {
  const { frames } = sceneWith(toTell(at(FURNACE), STORM), 'answered')
  const bursts = frames.filter(({ boss }) => boss?.burst !== undefined)

  it('is taut, then gone, then flat on the ground', () => {
    expect(bursts.map(({ boss }) => boss!.poses!.b0)).toEqual(['taut', 'gone', 'flop'])
    expect(bursts.map(({ sound }) => sound)).toEqual(['furnaceTaut', 'furnacePop', 'furnaceThump'])
    expect(lengthOf(bursts)).toBeLessThan(3200)
  })

  it('says so only once it lies there', () => {
    expect(bursts.map(({ callout }) => callout?.kind)).toEqual([undefined, undefined, 'answered'])
  })

  it('takes the warning down with the first bang', () => {
    for (const { battle } of bursts) expect(battle.boss).toMatchObject({ gauge: null, omen: null, notice: '' })
  })
})

// Its Guard gives way in the middle of a breath, long before it took enough
describe('a broken Guard', () => {
  const from = breathing()
  const lead = leadOf(from).id
  const text = 'It goes off like a cork'
  const events: BattleEvent[] = [{ t: 'guard', unit: lead, guard: 0 }, { t: 'break', unit: lead }, { t: 'boss', text, boss: from.boss! }]
  const frames = buildFrames(from, events, from)
  const bursts = frames.filter(({ boss }) => boss?.burst !== undefined)

  it('lets the cork fly just the same', () => {
    expect(bursts.map(({ boss }) => boss!.poses!.b0)).toEqual(['taut', 'gone', 'flop'])
    expect(bursts.map(({ callout }) => callout?.kind)).toEqual([undefined, undefined, 'break'])
  })

  it('says it while the giant lies there', () => {
    expect(frames.findIndex(({ callout }) => callout?.text === text)).toBeGreaterThan(frames.indexOf(bursts[2]!))
  })

  it('stays plain while it holds no breath', () => {
    const shut = viewOf(at(FURNACE))
    expect(buildFrames(shut, events, shut).some(({ boss }) => boss?.burst !== undefined)).toBe(false)
  })

  it('bursts only once when it had taken enough', () => {
    const { frames: all } = sceneWith(toTell(at(FURNACE), STORM), 'answered')
    expect(all.filter(({ boss }) => boss?.burst === 0)).toHaveLength(1)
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

  it('asks nobody to break it once it is broken', () => {
    const [lead, bubble] = foesOf(blown.to)
    const after = (unit: string) => follows(blown.to, { t: 'faint', unit }).boss!.notice
    expect(after(bubble!.id)).toBe('')
    expect(after(lead!.id)).toBe(blown.to.boss!.notice)
  })

  it.each([[1440, 640], [812, 300], [375, 560]])('has its plate clear of all others at %i wide', (width, height) => {
    const places = bossLayout(showOf(blown.to)!, blown.to, width, height)
    const [plate, own] = [places.b1!.plate, places[friendOf(blown.to).id]!.plate]
    if (width < 700) return expect(plate.w).toBe(0)
    if (plate.above !== undefined) return expect(plate).toMatchObject({ x: own.x, w: own.w })
    for (const { id } of blown.to.units.filter(({ side }) => side === 0)) expect(plate.x).toBeGreaterThanOrEqual(places[id]!.plate.x + places[id]!.plate.w)
  })
})
