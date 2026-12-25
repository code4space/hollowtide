import type { NatureId } from '@hollowtide/contracts'
import { describe, expect, it } from 'vitest'
import type { Ground } from './ground'
import { Living } from './living'
import { Follower, Pack, type Leader, type Spot, type World } from './pack'
import { farOf, Walker } from './walker'

const TICK = 1 / 60
const GROUND: Ground = { left: 0, right: 1200, back: 100, front: 220, solids: [{ x: 420, y: 150, halfX: 26, halfY: 8 }, { x: 760, y: 130, halfX: 30, halfY: 8 }] }
const SPOTS: Spot[] = [{ id: 'pool', x: 560, y: 190, acts: ['inspect'] }, { id: 'crate', x: 640, y: 130, acts: ['nibble', 'tilt'] }]
const WORLD: World = { ground: GROUND, spots: SPOTS }
const NATURES: NatureId[] = ['playful', 'shy', 'curious', 'sleepy', 'mischievous', 'protective', 'affectionate']

const follower = (nature: NatureId, form = 'brinepup', x = 480) => new Follower(new Living({ form, seed: nature, nature, rank: 3 }, { scene: { place: 'standing' } }), form, `${nature}-${form}`, x, 160)
const leaderAt = (x: number, moving = false): Leader => ({ x, y: 170, side: 1, moving })

function wait(pack: Pack, leader: Leader, seconds: number, each: () => void = () => undefined) {
  for (let i = 0; i < seconds / TICK; i++) {
    pack.step(TICK, WORLD, leader)
    each()
  }
}
function alone(nature: NatureId, form?: string) {
  const pack = new Pack()
  const one = follower(nature, form)
  pack.add(one)
  return { pack, one }
}
function usualDistance(nature: NatureId) {
  const { pack, one } = alone(nature)
  let [sum, count] = [0, 0]
  const leader = leaderAt(560)
  wait(pack, leader, 90, () => { sum += farOf(one, leader); count++ })
  return sum / count
}

describe('walkers', () => {
  it('arrive on their own feet, around what is in the way', () => {
    const walker = new Walker(new Living({ form: 'strandelope' }), 'strandelope', 340, 150)
    expect(walker.goTo(GROUND, [520, 150])).toBe(true)
    let steps = 0
    while (walker.going && steps++ < 60 * 30) {
      const before = { x: walker.x, y: walker.y }
      walker.step(TICK)
      expect(farOf(before, walker)).toBeLessThan(3)
      expect(Math.abs(walker.x - 420) < 26 && Math.abs(walker.y - 150) < 8).toBe(false)
    }
    expect([walker.x, walker.y]).toEqual([520, 150])
  })

  it('plant their feet by the way they went, not by the clock', () => {
    const frames = (dt: number) => {
      const living = new Living({ form: 'cairnox', seed: 'a' })
      return Array.from({ length: 40 }, () => { living.travel(1.5); return living.step(dt).frame })
    }
    expect(frames(1 / 60)).toEqual(frames(1 / 20))
    expect(new Set(frames(1 / 60)).size).toBe(4)
  })

  it('get up before they leave', () => {
    const walker = new Walker(new Living({ form: 'brinepup', nature: 'sleepy' }), 'brinepup', 100, 160)
    walker.living.perform('sleep')
    for (let i = 0; i < 300; i++) walker.step(TICK)
    expect(walker.living.asleep).toBe(true)
    walker.living.perform()
    walker.goTo(GROUND, [300, 160])
    walker.step(TICK)
    expect(walker.x).toBe(100)
    for (let i = 0; i < 1200; i++) walker.step(TICK)
    expect(walker.x).toBe(300)
  })

  it('leap up and land where they meant to', () => {
    const walker = new Walker(new Living({ form: 'quarrat' }), 'quarrat', 100, 160)
    walker.leapTo(130, 150, 24)
    let highest = 0
    while (walker.going) { walker.step(TICK); highest = Math.max(highest, walker.z) }
    expect([walker.x, walker.y, Math.round(walker.z)]).toEqual([130, 150, 24])
    expect(highest).toBeGreaterThan(24)
  })
})

describe('a pack', () => {
  it('keeps the distance of its nature', () => {
    const far = Object.fromEntries(NATURES.map((nature) => [nature, usualDistance(nature)])) as Record<NatureId, number>
    expect(far.affectionate).toBeLessThan(far.shy * 0.6)
    expect(far.affectionate).toBeLessThan(75)
    expect(far.shy).toBeGreaterThan(75)
  })

  it('has mischief run ahead and love walk behind', () => {
    const sideOf = (nature: NatureId) => {
      const { pack, one } = alone(nature)
      wait(pack, leaderAt(560), 30)
      return Math.sign(one.x - 560)
    }
    expect(sideOf('mischievous')).toBe(1)
    expect(sideOf('affectionate')).toBe(-1)
  })

  it('lets the sleepy ones nap, and brings them along later', () => {
    const { pack, one } = alone('sleepy')
    let slept = false
    wait(pack, leaderAt(560), 60, () => { slept ||= one.living.asleep })
    expect(slept).toBe(true)
    wait(pack, leaderAt(1000), 40)
    expect(farOf(one, leaderAt(1000))).toBeLessThan(170)
  })

  it('goes to see things when it is curious, one at a time', () => {
    const visits = (nature: NatureId) => {
      const { pack, one } = alone(nature)
      let count = 0
      let was = false
      wait(pack, leaderAt(560), 200, () => { const now = one.errand.kind === 'spot'; if (now && !was) count++; was = now })
      return count
    }
    expect(visits('curious')).toBeGreaterThan(visits('protective') + 2)
    const pack = new Pack()
    for (const [i, form] of ['brinepup', 'quarrat', 'sporrow', 'tonicat'].entries()) pack.add(follower('curious', form, 440 + i * 40))
    wait(pack, leaderAt(560), 90, () => {
      const taken = pack.members.flatMap(({ errand }) => (errand.kind === 'spot' ? [errand.spot.id] : []))
      expect(new Set(taken).size).toBe(taken.length)
    })
  })

  it('does not stand on each other', () => {
    const pack = new Pack()
    for (const [i, form] of ['brinepup', 'quarrat', 'sporrow', 'tonicat', 'yaklet', 'hedgerow'].entries()) pack.add(follower('affectionate', form, 300 + i * 12))
    wait(pack, leaderAt(560), 40)
    let close = 0
    let pairs = 0
    wait(pack, leaderAt(560), 20, () => pack.members.forEach((a, i) => pack.members.slice(i + 1).forEach((b) => { pairs++; if (farOf(a, b) < 14) close++ })))
    expect(close / pairs).toBeLessThan(0.05)
  })

  it('runs off with a present when it is that kind', () => {
    const { pack, one } = alone('mischievous')
    wait(pack, leaderAt(560), 10)
    let farthest = 0
    one.react('gifted')
    wait(pack, leaderAt(560), 9, () => { farthest = Math.max(farthest, farOf(one, leaderAt(560))) })
    expect(farthest).toBeGreaterThan(130)
  })
})
