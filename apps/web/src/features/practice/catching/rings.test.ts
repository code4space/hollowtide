import { beforeAll, describe, expect, it } from 'vitest'
import type { RingView, Touch } from '@hollowtide/contracts'
import { fromApi } from '../../../test/realFights'
import { judgeTouches } from '../../gacha/approach/judge'
import { GLOW, wholeApproach } from './rings'

interface Judging { judgeTouches: (approach: { rings: RingView[] }, touches: number[]) => Touch[] }
interface Capture { glowFor: (tier: number) => object }

let api: Judging & Capture
beforeAll(async () => {
  api = { ...await fromApi<Judging>('modules/gacha/approach.ts'), ...await fromApi<Capture>('content/capture.ts') }
}, 30_000)

const some = (count: number, most: number) => Array.from({ length: count }, () => Math.random() * most)

describe('the whole approach of the lesson', () => {
  it('has the glow of the shore, and the verdicts the server would give', () => {
    expect(GLOW).toEqual(api.glowFor(2))
    const rings = wholeApproach()
    for (let i = 0; i < 300; i += 1) {
      const touches = some(7, rings.at(-1)!.meets + 600)
      expect(judgeTouches(rings, touches)).toEqual(api.judgeTouches({ rings }, touches))
    }
  })

  it('holds one false ring and one long one, and leaves time between any two', () => {
    const rings = wholeApproach()
    expect(rings.filter(({ decoy }) => decoy)).toHaveLength(1)
    expect(rings.filter(({ hold }) => hold !== null)).toHaveLength(1)
    for (const [i, ring] of rings.slice(1).entries()) expect(ring.meets - ring.good).toBeGreaterThan(rings[i]!.meets + (rings[i]!.hold ?? 0) + rings[i]!.good)
  })
})
