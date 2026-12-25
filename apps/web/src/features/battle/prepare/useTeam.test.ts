import { describe, expect, it } from 'vitest'
import { creature } from '../../../test/fixtures'
import { weaknessesOf } from './useTeam'

describe('weaknessesOf', () => {
  it('lists the most shared weakness first', () => {
    const other = { ...creature, species: { ...creature.species, name: 'Other', weakTo: ['stone' as const, 'tide' as const] } }
    expect(weaknessesOf([other, creature])).toEqual([
      ['stone', ['Other']],
      ['tide', ['Other', 'Testkin']],
    ].sort((a, b) => b[1]!.length - a[1]!.length))
  })
})
