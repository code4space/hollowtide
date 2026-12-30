import { describe, expect, it } from 'vitest'
import type { CornerId } from '@hollowtide/contracts'
import { HAUNTS, LANDMARKS, SHELF, SIGNS, SPOTS, STALL, STALL_SOLID, START, STRANDED, type Place } from './coveMap'
import { groundOf, isFree, nearestFree, slide, viewLimits, type Ground } from './ground'
import { backAt, cornerAt, CORNERS, COVE, frontAt, surfaceAt } from './land'
import { Paths } from './paths'

const EVERYWHERE: readonly CornerId[] = ['shore', 'grove', 'cave', 'jetty']
const STAGES: readonly [string, Ground][] = [
  ['the shore open', groundOf(['shore'])], ['the grove open', groundOf(['shore', 'grove'])], ['the cave open', groundOf(['shore', 'grove', 'cave'])],
  ['everything open', groundOf(EVERYWHERE)], ['the market on the beach', groundOf(EVERYWHERE, [STALL_SOLID])],
]
const GRID = 4

// Every place feet can get to from the start
function reached(ground: Ground) {
  const key = (column: number, row: number) => row * 1000 + column
  const first = [Math.round(START[0] / GRID), Math.round(START[1] / GRID)] as const
  const seen = new Set([key(...first)])
  const edge = [first]
  while (edge.length) {
    const [column, row] = edge.pop()!
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const next = [column + dx, row + dy] as const
      if (seen.has(key(...next)) || !isFree(ground, next[0] * GRID, next[1] * GRID)) continue
      seen.add(key(...next))
      edge.push(next)
    }
  }
  return { seen, key }
}

describe.each(STAGES)('with %s', (_, ground) => {
  const paths = new Paths(ground)
  const here = (x: number) => x >= ground.left && x <= ground.right
  const places: [string, Place][] = [...Object.entries(SPOTS), ...Object.entries(LANDMARKS), ...Object.entries(SIGNS), ['shelf', SHELF], ['stall', STALL]]

  it('has no hole and no ground cut off from the rest', () => {
    const { seen, key } = reached(ground)
    const lost: string[] = []
    for (let x = COVE.left; x <= COVE.right; x += GRID) for (let y = 272; y <= 450; y += GRID)
      if (isFree(ground, x, y) && !seen.has(key(x / GRID, y / GRID))) lost.push(`${x},${y}`)
    expect(lost).toEqual([])
  })

  it('has free ground all the way from end to end', () => {
    for (let x = Math.ceil(ground.left); x < ground.right; x++) {
      const free = Array.from({ length: Math.floor(frontAt(x) - backAt(x)) }, (__, i) => isFree(ground, x, backAt(x) + i)).filter(Boolean)
      expect(free.length, `at ${x}`).toBeGreaterThan(24)
    }
  })

  it.each(places.filter(([, { stand }]) => here(stand[0])))('leads to %s', (__, { stand }) => {
    expect(isFree(ground, ...stand)).toBe(true)
    expect(paths.route(START, stand)?.at(-1)).toEqual(stand)
    expect(paths.route(stand, START)?.at(-1)).toEqual(START)
  })

  it('leads close to every place a Familiar likes', () => {
    for (const { id, x, y } of [...HAUNTS, ...STRANDED].filter((haunt) => here(haunt.x))) {
      const path = paths.route(START, [x, y])
      expect(path, id).not.toBeNull()
      expect(Math.hypot(path!.at(-1)![0] - x, path!.at(-1)![1] - y), id).toBeLessThanOrEqual(26)
    }
  })

  it('keeps the picture inside the world', () => {
    const [left, right] = viewLimits(ground)
    expect(left).toBeGreaterThanOrEqual(0)
    expect(left).toBeLessThan(ground.left)
    expect(right).toBeGreaterThan(ground.right)
  })
})

describe('sliding', () => {
  const ground = groundOf(EVERYWHERE)

  // 120 ms is the longest frame the stage lets through
  it('never enters something solid, however slow the frames are', () => {
    let seed = 7
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (const step of [2, 15, 60, 400]) {
      let at = START
      for (let i = 0; i < 4000; i++) {
        const angle = next() * Math.PI * 2
        at = slide(ground, at, Math.cos(angle) * step, Math.sin(angle) * step)
        expect(isFree(ground, ...at)).toBe(true)
      }
    }
  })

  it('stops at the boat instead of jumping over it', () => {
    const [x, y] = slide(ground, [1024, 350], 0, -300)
    expect(x).toBe(1024)
    expect(y).toBeGreaterThan(330)
  })

  it('finds free ground next to anything', () => {
    for (let x = -50; x < 3150; x += 37) expect(isFree(ground, ...nearestFree(ground, x, 330))).toBe(true)
  })
})

it('knows what is under your feet', () => {
  expect(surfaceAt(1230, 380)).toBe('sand')
  expect(surfaceAt(1560, 312)).toBe('mud')
  expect(surfaceAt(300, 330)).toBe('grass')
  expect(surfaceAt(2030, 394)).toBe('water')
  expect(surfaceAt(1900, 380)).toBe('stone')
  expect(surfaceAt(2600, 360)).toBe('wood')
})

it('puts every spot into its corner', () => {
  const corners: Record<string, CornerId> = { rockpool: 'shore', driftwood: 'shore', oldnet: 'shore', mudflat: 'shore', hollowtree: 'grove', bush: 'grove', stonering: 'grove', echopool: 'cave', crystals: 'cave', crabpot: 'jetty', lanternpost: 'jetty' }
  expect(Object.keys(SPOTS).sort()).toEqual(Object.keys(corners).sort())
  for (const [id, { x }] of Object.entries(SPOTS)) expect(cornerAt(x), id).toBe(corners[id])
  expect(Object.values(CORNERS).flat().every((x) => x >= COVE.left && x <= COVE.right)).toBe(true)
})
