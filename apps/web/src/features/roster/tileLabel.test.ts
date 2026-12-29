import { describe, expect, it } from 'vitest'
import { atStar, briefOf, familyAt, makeKin } from './testing'
import { tileLabel } from './tileLabel'

describe('what a portrait says aloud', () => {
  it('names where it comes from', () => {
    expect(tileLabel(makeKin({ origin: 'raised' }))).toContain('raised by you')
    expect(tileLabel(makeKin({ origin: 'grown' }))).toContain('came grown')
    expect(tileLabel(makeKin({ origin: null }))).not.toMatch(/raised|grown/)
  })
  it('only names the crest and the shine when they are there', () => {
    const plain = tileLabel(makeKin({ mastery: briefOf(familyAt(19, 0)) }))
    expect(plain).not.toMatch(/crest|radiant/)
    expect(tileLabel(makeKin({ mastery: briefOf(familyAt(20, 0)) }))).toContain('wears its house crest')
    expect(tileLabel(atStar(makeKin(), 5))).toContain('radiant')
  })
  it('says who is away', () => {
    expect(tileLabel(makeKin({ awayUntil: '2099-01-01T00:00:00Z' }))).toContain('at the mill')
  })
})
