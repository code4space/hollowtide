import { describe, expect, it } from 'vitest'
import { bodyOf, isWide, scaleFor, sceneBox, stageLayout, type Fighter, type Places } from './layout'

const SPRITES = ['maelshield', 'forgehorn', 'hedgerow', 'wreckluse', 'anglurk', 'rimeregent']
const team = (count: number, boss = false): Fighter[] =>
  ([0, 1] as const).flatMap((side) =>
    Array.from({ length: count }, (_, index) => ({ id: `${side}${index}`, side, boss: boss && side === 1 && index === 0, sprite: SPRITES[side * 3 + index]! })),
  )

const side = (places: Places, wanted: 0 | 1) => Object.entries(places).filter(([id]) => id.startsWith(String(wanted))).map(([, place]) => place)

const STAGES = [[375, 500], [375, 360], [812, 213], [768, 690], [1280, 470], [1440, 650], [1920, 830], [2560, 980]] as const

describe('stageLayout', () => {
  it.each(STAGES)('keeps plates of a team apart and on screen at %ix%i', (width, height) => {
    for (const count of [1, 2, 3]) for (const boss of [false, true]) {
      const placed = stageLayout(width, height, team(count, boss))
      for (const side of [0, 1]) {
        const plates = Object.entries(placed).filter(([id]) => id.startsWith(String(side))).map(([, { plate }]) => plate).sort((a, b) => a.x - b.x)
        plates.forEach(({ x, w }, index) => {
          expect(x).toBeGreaterThanOrEqual(0)
          expect(x + w).toBeLessThanOrEqual(width)
          if (index > 0) expect(x).toBeGreaterThanOrEqual(plates[index - 1]!.x + plates[index - 1]!.w)
        })
      }
    }
  })

  it.each(STAGES)('leaves room for plates over every head at %ix%i', (width, height) => {
    for (const { body } of side(stageLayout(width, height, team(3)), 1)) expect(body.y).toBeGreaterThan(40)
  })

  it('keeps the faces of a phone team on the screen', () => {
    for (const { body } of Object.values(stageLayout(375, 500, team(3), 3))) {
      expect(body.x).toBeGreaterThan(body.w * -0.08)
      expect(body.x + body.w).toBeLessThan(375 + body.w * 0.08)
    }
  })

  it('draws whole pixels, larger on larger screens', () => {
    expect(STAGES.map(([width, height]) => scaleFor(width, height, 1, isWide(width, height)))).toEqual([2, 1, 1, 3, 3, 3, 4, 6])
  })

  it('uses the finer pixels of phones between two sizes', () => {
    expect([1, 2, 3].map((density) => scaleFor(375, 360, density))).toEqual([1, 1, 4 / 3])
    expect(scaleFor(1440, 650, 2)).toBe(3)
  })

  it('shows a good part of every foe behind the team', () => {
    for (const height of [340, 400, 460, 520]) {
      const placed = stageLayout(390, height, team(3), 3)
      for (const column of [0, 1, 2]) {
        const [foe, mate] = [placed[`1${column}`]!.body, placed[`0${column}`]!.body]
        expect((mate.y - foe.y) / foe.h).toBeGreaterThan(0.4)
      }
    }
  })

  it('puts the teams side by side where one above the other would hide the foes', () => {
    const placed = stageLayout(812, 213, team(3))
    for (const { body, plate } of side(placed, 0)) {
      expect(plate.x + plate.w).toBeLessThanOrEqual(406)
      expect(body.x + body.w / 2).toBeLessThan(406)
    }
    for (const { body } of side(placed, 1)) {
      expect(body.x + body.w / 2).toBeGreaterThan(406)
      expect(body.y + body.h).toBeLessThanOrEqual(213)
    }
    expect([[768, 690], [375, 160]].some(([width, height]) => isWide(width!, height!))).toBe(false)
    // Not with a boss, that has rules of its own
    expect(isWide(812, 213, team(3, true))).toBe(false)
  })

  it('draws a boss bigger, in the middle, behind its crew', () => {
    const placed = stageLayout(1440, 650, team(3, true))
    expect(placed['10']!.scale).toBe(placed['11']!.scale + 1)
    expect(placed['10']!.x).toBeGreaterThan(placed['11']!.x)
    expect(placed['10']!.x).toBeLessThan(placed['12']!.x)
    expect(placed['10']!.body.y + placed['10']!.body.h).toBeLessThan(placed['11']!.body.y + placed['11']!.body.h)
  })
})

it('covers the stage with a whole multiple of the scene', () => {
  for (const [width, bottom, feet, scale] of [[375, 560, 300, 2], [1440, 710, 470, 3], [1280, 550, 380, 3], [2560, 1050, 700, 6]] as const) {
    const box = sceneBox(width, bottom, feet, scale)
    expect(box.w % 480).toBe(0)
    expect(box.y).toBeLessThanOrEqual(0)
    expect(box.y + box.h).toBeGreaterThanOrEqual(bottom)
    expect(box.x).toBeLessThanOrEqual(0)
  }
})

it('falls back to a usual body for unknown art', () => {
  expect(bodyOf('nobody', 1)).toEqual({ left: 14, top: 14, right: 82, bottom: 90 })
})
