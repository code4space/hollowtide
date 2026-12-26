import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { SceneFile } from '../hub/scene/data'
import { boxesOf, boxOfBody } from './boxes'
import { LANDMARKS, SHELF, SIGNS, SPOTS, STALL, type Place } from './coveMap'
import type { Point } from './land'
import { hitTarget, pickTarget, type Target } from './targets'

const make = (id: string, x: number, more: Partial<Target> = {}): Target => ({ id, kind: 'spot', name: id, verb: 'Search', x, y: 300, stand: [x, 320], reach: 44, boxes: [boxOfBody(x, more.y ?? 300, 0, 64)], ...more })

// The real pictures, with their real sizes
const { sprites } = JSON.parse(readFileSync(join(process.cwd(), 'public/scenes/cove/scene.json'), 'utf8')) as SceneFile
const pictures = { info: (name: string) => sprites[name]! }
const PLACES = Object.entries({ ...LANDMARKS, ...SPOTS, ...Object.fromEntries(Object.entries(SIGNS).map(([id, place]) => [`sign ${id}`, place])), shelf: SHELF, stall: STALL })
const lying = (id: string, { x, y, stand, drawn }: Place) => make(id, x, { y, stand, boxes: boxesOf(pictures, drawn) })

describe('the prompt', () => {
  it('shows nothing out of reach', () => {
    expect(pickTarget([make('pool', 100)], [300, 320], 1)).toBeNull()
  })

  it('takes the nearer of two', () => {
    expect(pickTarget([make('near', 110), make('far', 135)], [105, 320], -1)?.id).toBe('near')
  })

  it('takes the one you look at if both are as near', () => {
    const pair = [make('left', 80), make('right', 120)]
    expect(pickTarget(pair, [100, 320], 1)?.id).toBe('right')
    expect(pickTarget(pair, [100, 320], -1)?.id).toBe('left')
  })

  it('does not flicker between two', () => {
    const pair = [make('left', 80), make('right', 120)]
    for (const side of [1, -1]) for (const current of ['left', 'right']) expect(pickTarget(pair, [100, 320], side, current)?.id).toBe(current)
  })

  it('comes up all along the boat, for whoever walks there', () => {
    const boat = lying('boat', LANDMARKS.boat!)
    for (const x of [960, 1024, 1090]) expect(pickTarget([boat], [x, 350], 1)?.id).toBe('boat')
    for (const x of [890, 1160]) expect(pickTarget([boat], [x, 350], 1)).toBeNull()
  })

  it('prefers a place that still hides something', () => {
    expect(pickTarget([make('searched', 100, { done: true }), make('fresh', 118)], [105, 320], 1)?.id).toBe('fresh')
  })

  it('prefers somebody unmet to a toy', () => {
    expect(pickTarget([make('fire', 100, { kind: 'toy' }), make('stranger', 125, { kind: 'stranger' })], [105, 320], -1)?.id).toBe('stranger')
  })
})

describe('a tap', () => {
  it.each(PLACES)('lands on all that is drawn of: %s', (id, place) => {
    const target = lying(id, place)
    expect(target.boxes.length).toBeGreaterThan(0)
    for (const { left, right, top, bottom } of target.boxes) {
      const corners: Point[] = [[left + 1, top + 1], [right - 1, top + 1], [left + 1, bottom - 1], [right - 1, bottom - 1]]
      for (const spot of corners) expect(hitTarget([target], spot)?.id).toBe(id)
    }
    const [west, lowest] = [Math.min(...target.boxes.map(({ left }) => left)), Math.max(...target.boxes.map(({ bottom }) => bottom))]
    expect(hitTarget([target], [west - 12, lowest])).toBeNull()
    expect(hitTarget([target], [target.x, lowest + 12])).toBeNull()
  })

  it('looks at the boat from bow to stern', () => {
    const boat = lying('boat', LANDMARKS.boat!)
    for (const x of [952, 980, 1024, 1070, 1096]) expect(hitTarget([boat], [x, 300])?.id).toBe('boat')
    for (const x of [930, 1120]) expect(hitTarget([boat], [x, 300])).toBeNull()
  })

  it('reaches somebody in front of a large thing, and the thing beside them', () => {
    const all = [lying('boat', LANDMARKS.boat!), make('kin', 980, { kind: 'familiar', y: 350 })]
    expect(hitTarget(all, [980, 310])?.id).toBe('kin')
    expect(hitTarget(all, [1070, 310])?.id).toBe('boat')
  })

  it('reaches somebody who stands on something flat', () => {
    const all = [lying('pool', SPOTS.rockpool!), make('kin', 1080, { kind: 'familiar', y: 410 })]
    expect(hitTarget(all, [1080, 400])?.id).toBe('kin')
  })

  it('forgives a little, for the nearest', () => {
    const [left, right] = [make('left', 100), make('right', 190)]
    const gap = (left.boxes[0]!.right + right.boxes[0]!.left) / 2
    expect(hitTarget([left, right], [left.boxes[0]!.right + 4, 270])?.id).toBe('left')
    expect(hitTarget([left, right], [gap, 270])).toBeNull()
  })

  it('lands on the body, not only on the feet', () => {
    expect(hitTarget([make('kin', 100, { kind: 'familiar' })], [110, 250])?.id).toBe('kin')
    expect(hitTarget([make('kin', 100, { kind: 'familiar' })], [160, 250])).toBeNull()
  })

  it('takes whoever stands in front', () => {
    const pair = [make('behind', 100, { kind: 'familiar', y: 300 }), make('front', 105, { kind: 'familiar', y: 320 })]
    expect(hitTarget(pair, [102, 290])?.id).toBe('front')
  })
})
