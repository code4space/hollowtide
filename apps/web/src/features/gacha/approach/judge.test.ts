import { expect, it } from 'vitest'
import type { Charm, Press, RingView, Touch } from '@hollowtide/contracts'
import shared from '../../../../../../packages/contracts/fixtures/approach.json'
import { judgeTouches, mendedOf, qualityOf } from './judge'

const ring = (meets: number, patch: Partial<RingView> = {}): RingView => ({ opens: meets - 1000, meets, perfect: 100, good: 250, pace: 'even', decoy: false, hold: null, ...patch })
const three = [ring(1700), ring(2800), ring(3900)]
const withDecoy = [ring(1700), ring(2800, { decoy: true }), ring(3900)]

interface Case { name: string; rings: readonly RingView[]; touches: Press[]; charm: Charm; verdicts: Touch[]; quality: number; mended?: number | null }
const CASES: Case[] = [
  { name: 'all on the glow', rings: three, touches: [1700, 2800, 3900], charm: 'reed', verdicts: ['perfect', 'perfect', 'perfect'], quality: 1 },
  { name: 'the edge of Perfect belongs to it', rings: three, touches: [1600, 2900, 4001], charm: 'reed', verdicts: ['perfect', 'perfect', 'good'], quality: 2.5 / 3 },
  { name: 'the edge of Good belongs to it', rings: three, touches: [1450, 3050, 4151], charm: 'reed', verdicts: ['good', 'good', 'missed'], quality: 1 / 3 },
  { name: 'nobody touched', rings: three, touches: [], charm: 'shell', verdicts: ['missed', 'missed', 'missed'], quality: 0 },
  { name: 'a pearl forgives', rings: three, touches: [], charm: 'pearl', verdicts: ['missed', 'missed', 'missed'], quality: 0.5 },
  { name: 'too early uses the ring up', rings: three, touches: [1300, 1700], charm: 'reed', verdicts: ['missed', 'missed', 'missed'], quality: 0 },
  { name: 'far too early means nothing', rings: three, touches: [900, 1700], charm: 'reed', verdicts: ['perfect', 'missed', 'missed'], quality: 1 / 3 },
  { name: 'a decoy that was left alone', rings: withDecoy, touches: [1700, 3900], charm: 'reed', verdicts: ['perfect', 'ignored', 'perfect'], quality: 1 },
  { name: 'a decoy that was touched', rings: withDecoy, touches: [1700, 2750, 3900], charm: 'reed', verdicts: ['perfect', 'startled', 'perfect'], quality: 0.75 },
  { name: 'never below nothing', rings: withDecoy, touches: [2800], charm: 'reed', verdicts: ['missed', 'startled', 'missed'], quality: 0 },
  { name: 'startled, but a pearl still forgives', rings: withDecoy, touches: [2800], charm: 'pearl', verdicts: ['missed', 'startled', 'missed'], quality: 0.5 },
  { name: 'late for one is not early for the next', rings: [ring(1700), ring(2300)], touches: [1960, 2300], charm: 'reed', verdicts: ['missed', 'perfect'], quality: 0.5 },
  { name: 'touches out of order', rings: three, touches: [3900, 1700, 2800], charm: 'reed', verdicts: ['perfect', 'perfect', 'perfect'], quality: 1 },
  { name: 'no rings at all', rings: [], touches: [100], charm: 'moon', verdicts: [], quality: 1 },
]

it.each(CASES)('judges: $name', ({ rings, touches, charm, verdicts, quality }) => {
  expect(judgeTouches(rings, touches)).toEqual(verdicts)
  expect(qualityOf(verdicts, charm)).toBeCloseTo(quality, 10)
})

it('does not reward hammering', () => {
  const hammered = Array.from({ length: 60 }, (_, i) => i * 80)
  expect(qualityOf(judgeTouches(three, hammered), 'reed')).toBeLessThan(0.5)
})

// The server is tested with the very same cases
it.each(shared as unknown as Case[])('agrees with the server: $name', ({ rings, touches, charm, verdicts, quality, mended }) => {
  expect(judgeTouches(rings, touches)).toEqual(verdicts)
  expect(mendedOf(verdicts, charm)).toBe(mended)
  expect(qualityOf(verdicts, charm)).toBeCloseTo(quality, 10)
})
