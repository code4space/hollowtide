import { expect, it } from 'vitest'
import { SPOTS, START, STALL } from './coveMap'
import { groundOf, isFree } from './ground'
import type { Point } from './land'
import { Paths } from './paths'

const ground = groundOf(['shore', 'grove', 'cave', 'jetty'])
const paths = new Paths(ground)

function clear(from: Point, path: readonly Point[]) {
  let [x, y] = from
  for (const [nx, ny] of path) {
    const steps = Math.ceil(Math.hypot(nx - x, ny - y))
    for (let i = 1; i <= steps; i++) if (!isFree(ground, x + ((nx - x) * i) / steps, y + ((ny - y) * i) / steps)) return false
    ;[x, y] = [nx, ny]
  }
  return true
}

it('walks straight if nothing is in the way', () => {
  expect(paths.route([1200, 380], [1290, 400])).toEqual([[1290, 400]])
})

it('goes around what is solid', () => {
  const [from, to]: Point[] = [[1096, 372], [1096, 422]]
  const path = paths.route(from!, to!)!
  expect(path.length).toBeGreaterThan(1)
  expect(clear(from!, path)).toBe(true)
})

it('never cuts a corner between any two spots', () => {
  const places = Object.entries(SPOTS)
  for (const [a, from] of places) for (const [b, to] of places) {
    if (a === b) continue
    expect(clear(from.stand, paths.route(from.stand, to.stand)!), `${a} to ${b}`).toBe(true)
  }
})

it('stops next to a solid thing somebody tapped', () => {
  const end = paths.route(START, [1024, 322])!.at(-1)!
  expect(isFree(ground, ...end)).toBe(true)
  expect(Math.hypot(end[0] - 1024, end[1] - 322)).toBeLessThan(90)
})

it('finds a way around the stall on market day', () => {
  const market = groundOf(['shore'], [{ x: STALL.x, y: STALL.y - 4, halfX: 66, halfY: 9 }])
  const path = new Paths(market).route([1300, 350], STALL.stand)!
  expect(path.at(-1)).toEqual(STALL.stand)
  expect(path.length).toBeGreaterThan(1)
})
