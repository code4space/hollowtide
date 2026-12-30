import { describe, expect, it } from 'vitest'
import type { NatureId } from '@hollowtide/contracts'
import { isUrgent, reactionOf, witnessOf } from './reactions'

const NATURES: NatureId[] = ['playful', 'shy', 'curious', 'sleepy', 'mischievous', 'protective', 'affectionate']

describe('seeing somebody fall', () => {
  it('moves every nature in its own way', () => {
    for (const kind of ['friendFell', 'foeFell'] as const) {
      const ways = NATURES.map((nature) => witnessOf(kind, nature)!.join())
      expect(new Set(ways).size).toBe(NATURES.length)
    }
  })
  it('interrupts for a friend, and leaves other reactions alone', () => {
    expect(isUrgent('friendFell')).toBe(true)
    expect(isUrgent('foeFell')).toBe(false)
    expect(witnessOf('win', 'shy')).toBeNull()
    expect(reactionOf('win', 'shy')).toContain('cheer')
  })
})
