import { describe, expect, it } from 'vitest'
import { SKILLS } from '../../audio/names'
import { SKETCHES } from './fx/show/sketches'
import { ownSound } from './move'

describe('the sound of a skill', () => {
  it('belongs to a skill with a sketch, for every one of them', () => {
    const heard = Object.keys(SKETCHES).map((skillId) => ownSound({ skillId })).filter(Boolean)
    expect(heard.sort()).toEqual([...SKILLS].sort())
  })

  it('is left to the element for all others', () => {
    expect(ownSound({ skillId: 'toString' })).toBeUndefined()
    expect(ownSound({ skillId: null })).toBeUndefined()
  })
})
