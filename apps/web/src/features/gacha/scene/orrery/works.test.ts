import type { Element, Tier } from '@hollowtide/contracts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { F } from '../../../../life/frames'
import { viewFor } from '../../../../stage/view'
import { makeGuest } from '../../../../test/guests'
import { paper } from '../../../../test/stage'
import { callCues, revealCues } from '../../show/cues'
import type { Act } from '../../show/Director'
import { gradeOf, scriptFor } from '../../show/script'
import { spotIn } from '../layout'
import { STILL, type Body } from '../ways'
import { FALLING_NAMES, fallingNamed, fallingNameOf } from './arrivals'
import { Beat } from './Beat'
import { cloudAt, Dome, HIDES } from './dome'
import { orreryLayoutFor } from './layout'
import { eased, lightsOf, poseOf } from './poses'
import { ARMS, laidAt, MIDDLE, seenAt } from './space'
import { Weather } from './Weather'

const TIERS: Tier[] = [1, 2, 3, 4, 5, 6, 7, 8]
const ELEMENTS: Element[] = ['gale', 'spark', 'lumen']
const SEAT = [0, 8] as const
const TALL = 60
const WAY = Array.from({ length: 101 }, (_, i) => i / 100)

const pen = () => Object.assign(paper().context, { createImageData: (width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4) }) })
beforeEach(() => { vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen() as never) })
afterEach(() => vi.restoreAllMocks())

describe('two pictures that are painted dot by dot', () => {
  const frames = (pace: number) => Array.from({ length: 40 }, (_, i) => i / pace)
  const paintedAt = (pace: number) => {
    const [first, second] = [new Beat(), new Beat()]
    return frames(pace).map((time) => [first.take(time), second.take(time, first.isDue(time) || time === 0)])
  }

  it('take turns on a fast page', () => {
    const later = paintedAt(60).slice(4)
    for (const [first, second] of later) expect(Number(first) + Number(second)).toBeLessThanOrEqual(1)
    expect(later.flat().filter(Boolean).length).toBeGreaterThanOrEqual(30)
  })
  it('are both painted every time on a slow one', () => {
    expect(paintedAt(24).flat().every(Boolean)).toBe(true)
  })
  it('are painted at once after a change', () => {
    const beat = new Beat()
    expect([beat.take(1), beat.take(1.01)]).toEqual([true, false])
    beat.renew()
    expect(beat.take(1.02)).toBe(true)
  })
})

describe('the sky the lens looks at', () => {
  const after = (weather: Weather, seconds: number, wanted: Element | null, during: Act['kind'] = 'rest') => {
    for (let t = 0; t < seconds; t += 1 / 30) weather.step(1 / 30, wanted, during)
    return [weather.blows, weather.crackles, weather.shines].map((power) => Math.round(power * 10) / 10)
  }
  it('lets one weather go before the next one comes, and clears up', () => {
    const weather = new Weather()
    expect(after(weather, 3, 'gale')).toEqual([1, 0, 0])
    expect(after(weather, 0.1, 'spark')[1]).toBe(0)
    expect(after(weather, 3, 'spark')).toEqual([0, 1, 0])
    expect(after(weather, 3, null)).toEqual([0, 0, 0])
  })
  it('steps back while somebody searches, and is gone while the rings close', () => {
    const weather = new Weather()
    expect(after(weather, 4, 'spark', 'reveal')[1]).toBeLessThan(0.5)
    expect(after(weather, 4, 'spark', 'approach')[1]).toBe(0)
    expect(after(weather, 4, 'spark', 'rest')[1]).toBe(1)
  })
  it('knows nothing of elements that live elsewhere', () => {
    const weather = new Weather()
    weather.settle('ember', 'rest')
    expect([weather.blows, weather.crackles, weather.shines]).toEqual([0, 0, 0])
  })
  it.each(ELEMENTS)('draws %s on every size', (element) => {
    const weather = new Weather()
    weather.settle(element, 'rest')
    for (const [left, floor, rail] of [[90, 130, 96], [200, 180, 150]] as const) for (let time = 0; time < 3; time += 0.1) weather.draw(pen(), left, floor, rail, time)
  })
})

describe.each(FALLING_NAMES)('somebody who comes by %s', (name) => {
  const falling = fallingNamed(name, 'spark')
  const bodyAt = (way: number, narrow = false): Body => ({ ...STILL, ...falling.body(way, [...SEAT], narrow, TALL) })
  it('stands on the seat in the end', () => {
    for (const narrow of [false, true]) {
      const { x, y, lift, show, tall = 1, wide = 1, dark = 0, sink = 0 } = bodyAt(1, narrow)
      expect(show).toBe(true)
      expect(Math.abs(x - SEAT[0])).toBeLessThan(1.5)
      expect(Math.abs(y - SEAT[1])).toBeLessThan(1.5)
      expect(Math.abs(lift)).toBeLessThan(1.5)
      expect(Math.abs(tall - 1)).toBeLessThan(0.08)
      expect(Math.abs(wide - 1)).toBeLessThan(0.08)
      expect([dark, sink]).toEqual([0, 0])
    }
  })
  it('never jumps while it can be seen', () => {
    let last = bodyAt(0)
    for (const way of WAY) {
      const body = bodyAt(way)
      for (const value of [body.x, body.y, body.lift, body.tall ?? 1, body.wide ?? 1, body.lean ?? 0]) expect(Number.isFinite(value)).toBe(true)
      if (last.show && body.show) expect(Math.hypot(body.x - last.x, body.lift - last.lift)).toBeLessThan(40)
      expect(body.frame ?? 0).toBeLessThanOrEqual(F.moveHigh)
      last = body
    }
  })
  it('draws at every moment, and sounds in order', () => {
    const ctx = pen()
    for (const way of WAY) for (const part of [falling.behind, falling.before]) part?.({ ctx, x: 200, y: 160, way, half: 30, tall: TALL, time: way * 3, seat: [...SEAT], narrow: false, room: 170 })
    const cues = falling.cues(1.2)
    expect(cues.length).toBeGreaterThan(0)
    for (const { at } of cues) expect(at).toBeLessThanOrEqual(1.2 + 1e-9)
  })
})

describe('the way somebody comes', () => {
  const nameOf = (tier: Tier, elements: Element[], patch = {}) => fallingNameOf({ sprite: 'brinepup', role: 'Combat', tier, elements, nature: 'playful', grown: false, ...patch } as never)
  it('belongs to its element', () => {
    for (const tier of [2, 4, 6] as Tier[]) expect(new Set(ELEMENTS.map((element) => nameOf(tier, [element]))).size).toBe(ELEMENTS.length)
  })
  it('is kept for the greatest', () => {
    expect(nameOf(8, ['lumen'])).toBe('fetch')
    for (const tier of TIERS.slice(0, 7)) for (const element of ELEMENTS) expect(nameOf(tier, [element])).not.toBe('fetch')
  })
  it('hides nothing of somebody grown', () => {
    for (const element of ELEMENTS) expect(nameOf(5, [element], { grown: true, nature: 'curious' })).not.toBe('peer')
  })
})

describe('the rings', () => {
  const act = (tier: Tier) => ({ kind: 'reveal' as const, guest: makeGuest(tier), script: scriptFor({ tier, fresh: true }) })
  it('light up one by one, as many as the tier', () => {
    for (const tier of TIERS) {
      const reveal = act(tier)
      const { climb, told } = reveal.script
      expect(climb).toHaveLength(tier)
      for (const [i, at] of climb.entries()) expect(poseOf(reveal, at + 0.001, null).lights).toBeGreaterThanOrEqual(i + 1)
      expect(poseOf(reveal, told - 0.001, null).lights).toBe(tier)
    }
  })
  it('hold still while the greatest runs across the dark', () => {
    const reveal = act(8)
    const { told, turned } = reveal.script
    expect(poseOf(reveal, told + (turned - told) * 0.6, null).pace).toBe(0)
  })
  it('make room above the guest while it decides', () => {
    expect(poseOf({ kind: 'approach', guest: makeGuest(3), charm: 'reed' }, 1, 3).lifted).toBe(1)
  })
  it('never jump from one pose to the next', () => {
    const [from, to] = [poseOf({ kind: 'rest' }, 0, null), poseOf({ kind: 'approach', guest: makeGuest(3), charm: 'reed' }, 0, 3)]
    expect(eased(from, to, 1 / 60).lifted).toBeLessThan(0.2)
    expect(eased(from, to, 5).lifted).toBeCloseTo(1, 2)
  })
})

describe('the galaxy in the floor', () => {
  it('lights one more arm for every grade, up to all of them', () => {
    const lit = TIERS.map((tier) => lightsOf({ kind: 'rest' }, 0, { grade: gradeOf(tier), tier }, 0).arms)
    expect(lit).toEqual([...lit].sort((a, b) => a - b))
    expect(lit.at(-1)).toBe(ARMS)
  })
  it('tells no tier before it is told', () => {
    for (const tier of TIERS) {
      const guest = makeGuest(tier)
      const script = scriptFor({ tier, fresh: true })
      expect(lightsOf({ kind: 'reveal', guest, script }, script.told - 0.01, null, 0).arms).toBeLessThan(1)
    }
  })
  it('is laid in arms around the middle', () => {
    const arms = new Set<number>()
    for (let i = 0; i < 360; i++) {
      const stone = laidAt(Math.cos(i) * 90, MIDDLE + Math.sin(i) * 30).stone
      if (stone) arms.add(stone.arm)
    }
    expect(arms.size).toBe(ARMS)
    expect(laidAt(0, MIDDLE).reach).toBe(0)
    expect(seenAt([0, 0, 0])).toEqual([0, MIDDLE])
  })
})

describe('whoever leaves', () => {
  const trip = (to: 'hollow' | 'left' | 'right') => ({ parting: { to, hops: 0 }, from: 0, away: 260 }) as never
  it('is gone at the end, over the edge or into the bowl', () => {
    const dome = new Dome()
    expect(dome.leaves(1, trip('right')).x).toBeGreaterThan(250)
    expect(dome.leaves(1, trip('left')).x).toBeLessThan(-250)
    const hidden = dome.leaves(1, trip('hollow'))
    expect(hidden.x).toBe(HIDES[0])
    expect(hidden.sink ?? 0).toBeGreaterThan(40)
  })
  it('is met by a cloud that comes to the edge first', () => {
    expect(Math.abs(cloudAt(0.3, 1, 260).x)).toBeLessThan(Math.abs(cloudAt(0, 1, 260).x))
    expect(cloudAt(1, 1, 260).x).toBeGreaterThan(260)
  })
})

it('hangs the lens inside every page', () => {
  for (const [width, height] of [[320, 568], [375, 720], [780, 360], [820, 1180], [1280, 720], [2560, 1080]] as const) {
    const view = viewFor(width, height)
    const [half, high] = spotIn(view)
    const { rail, aside } = orreryLayoutFor(view)
    expect(rail).toBeLessThan(high)
    expect(Math.sin(aside) * rail).toBeLessThan(half)
  }
})

it('clicks while it searches, and says nothing about whoever comes', () => {
  const named = callCues(null, 'orrery').flatMap((cue) => ('sound' in cue ? [cue.sound] : []))
  expect(named).toContain('orreryGear')
  expect(named).not.toContain('reeds')
  expect(callCues(null, 'orrery').at(-1)!.at).toBeGreaterThan(7)
  for (const tier of TIERS) {
    const before = (element: Element) => {
      const guest = makeGuest(tier, { place: 'orrery' })
      const script = scriptFor({ tier, fresh: true })
      return revealCues(script, { ...guest, species: { ...guest.species, elements: [element] } }).filter(({ at }) => at < script.told)
    }
    expect(before('gale')).toEqual(before('spark'))
  }
})
