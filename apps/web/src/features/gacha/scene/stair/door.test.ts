import { describe, expect, it } from 'vitest'
import type { NatureId } from '@hollowtide/contracts'
import { viewFor } from '../../../../stage/view'
import { SEAT, spotIn } from '../layout'
import { partingOf } from '../partings'
import { UNDER, WATER } from './door'

const NATURES: NatureId[] = ['shy', 'curious', 'playful', 'sleepy', 'mischievous', 'protective', 'affectionate']
const leaving = (nature: NatureId, way: number, away = 200) => WATER.leaves(way, { parting: partingOf(nature), from: SEAT[0], away, climb: 0 } as Parameters<typeof WATER.leaves>[1])

describe('leaving through the water', () => {
  it.each(NATURES)('takes somebody %s all the way under', (nature) => {
    const first = leaving(nature, 0)
    expect(first).toMatchObject({ x: SEAT[0], y: SEAT[1], sink: 0, show: true })
    expect(leaving(nature, 1).show).toBe(false)
    let deepest = 0
    for (let way = 0; way <= 1; way += 0.02) {
      const { sink = 0, lift, x } = leaving(nature, way)
      // Nobody comes up again
      expect(sink).toBeGreaterThanOrEqual(deepest - 0.01)
      deepest = sink
      expect(lift).toBeGreaterThanOrEqual(0)
      expect(Number.isFinite(x)).toBe(true)
    }
    expect(deepest).toBeGreaterThan(UNDER * 0.8)
  })

  it('stays on a narrow screen until it is under', () => {
    for (const nature of NATURES) for (let way = 0; way < 0.6; way += 0.02) expect(Math.abs(leaving(nature, way, 94).x)).toBeLessThan(94)
  })

  it('lets the shy look back where the smallest phone can see it', () => {
    for (const [width, height] of [[320, 568], [375, 720], [780, 360]] as const) {
      const view = viewFor(width, height)
      const [x, y] = spotIn(view)
      expect(x + WATER.at[0]).toBeGreaterThan(16)
      expect(y + WATER.at[1]).toBeLessThan(view.height - 40)
    }
  })
})
