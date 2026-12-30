import { describe, expect, it, vi } from 'vitest'
import type { TideId } from '@hollowtide/contracts'
import { STALL_SOLID, START } from '../coveMap'
import { groundOf, isFree } from '../ground'
import { Paths } from '../paths'
import type { Guest } from './living'
import { hourOf, tideScene, type TideKit } from './tides'

const EVENTS: readonly TideId[] = ['lanternNight', 'gullRaid', 'fogBell', 'marketDay', 'fallingStars']
// Only the shore is certain to be open
const ground = groundOf(['shore'], [STALL_SOLID])
const paths = new Paths(ground)
const drifter: Guest = { x: 1250, y: 400, speed: 0, cheerful: false, drifter: true }

function open(id: TideId) {
  let seed = 5
  const say = vi.fn()
  const kit = {
    atlas: { info: () => ({ at: [0, 0, 18, 18], foot: [9, 17] }) }, bits: { mark: vi.fn() }, sound: vi.fn(), say, random: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    isFree: (x: number, y: number) => isFree(ground, x, y), reach: [ground.left, ground.right],
  } as unknown as TideKit
  return { scene: tideScene(id, kit), say }
}

describe.each(EVENTS)('%s', (id) => {
  it('puts its toy only where a new player can walk', () => {
    const { scene } = open(id)
    for (let second = 0; second < 240; second++) {
      for (let i = 0; i < 20; i++) scene.step(1 / 20, [drifter], second + i / 20)
      for (const { id: toy, stand } of scene.targets()) {
        const end = paths.route(START, stand)?.at(-1)
        expect(end, toy).toBeDefined()
        expect(Math.hypot(end![0] - stand[0], end![1] - stand[1]), `${toy} at ${stand}`).toBeLessThan(24)
        if (second % 9 === 0) scene.act(toy)
      }
    }
  })

  it('bears two quick taps, and taps on nothing', () => {
    const { scene } = open(id)
    for (let i = 0; i < 400; i++) {
      scene.step(1 / 20, [drifter], i / 20)
      scene.act('tide:nothing')
      scene.act('tide:nothing')
    }
    expect(scene.items(20)).toBeInstanceOf(Array)
  })
})

it('answers once somebody pushes the lantern off', () => {
  const { scene, say } = open('lanternNight')
  scene.act('tide:lantern')
  scene.act('tide:lantern')
  expect(say).toHaveBeenCalledTimes(1)
  expect(scene.targets()).toEqual([])
})

describe('for those who want no motion', () => {
  const still = (id: TideId) => {
    const opened = open(id)
    const pass = (seconds: number) => { for (let i = 0; i < seconds * 20; i++) opened.scene.step(1 / 20, [drifter], 0, true) }
    return { ...opened, pass }
  }
  it('lands the gulls at once, and takes them away at once', () => {
    const { scene, say, pass } = still('gullRaid')
    pass(0.1)
    // The crust and three gulls
    expect(scene.items(0)).toHaveLength(4)
    scene.act('tide:gulls')
    pass(0.1)
    expect(say).toHaveBeenCalledTimes(1)
    expect([scene.targets(), scene.items(0).length]).toEqual([[], 1])
    pass(30)
    expect(scene.targets()).toHaveLength(1)
  })
  it.each(['lanternNight', 'fogBell', 'fallingStars'] as const)('still has something to do in %s', (id) => {
    const { scene, say, pass } = still(id)
    for (let i = 0; i < 40 && !scene.targets().length; i++) pass(1)
    scene.act(scene.targets()[0]!.id)
    expect(say).toHaveBeenCalledTimes(1)
  })
})

it('brings its own evening only by day', () => {
  expect(hourOf('lanternNight', 12)).toBeCloseTo(19.6)
  expect(hourOf('fallingStars', 12)).toBeCloseTo(21.6)
  expect(hourOf('fallingStars', 23)).toBe(23)
  expect(hourOf('fogBell', 12)).toBe(12)
  expect(hourOf(null, 9)).toBe(9)
})
