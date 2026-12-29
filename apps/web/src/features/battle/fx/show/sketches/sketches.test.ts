import { describe, expect, it } from 'vitest'
import { ROSTER } from '../../../../../../../api/src/content/roster'
import { skillsFor, ultimateOf } from '../../../../../../../api/src/content/skills'
import { SLEEPERS } from '../../../../../../../api/src/content/sleepers'
import { castAt, paper } from '../../../../../test/stage'
import { createPool } from '../../particles'
import { STAGED } from '../../signatures'
import { Kit } from '../kit'
import { SKETCHES } from '.'

const LONGEST = 1.1
const moves = SLEEPERS.flatMap((sleeper) => Object.values(sleeper.moves).map(({ skill }) => skill)).filter(({ style }) => style !== 'ultimate')
// An ultimate that strikes again on a later turn comes back as a plain move
const later = ROSTER.filter(({ source }) => source !== 'part').map((species) => ultimateOf(species)).filter(({ effects }) => effects.some(({ kind }) => kind === 'later')).map(({ id }) => id)
const skills = new Set([...ROSTER.flatMap((species) => skillsFor(species)), ...moves].map(({ id }) => id))

describe('skills', () => {
  it('have a picture of their own, every one of them', () => {
    const drawn = [...STAGED, ...Object.keys(SKETCHES)]
    expect([...skills].filter((id) => !drawn.includes(id))).toEqual([])
    expect(Object.keys(SKETCHES).filter((id) => !skills.has(id) && !later.includes(id))).toEqual([])
  })

  it('are drawn or made of parts, never both, and only for skills there are', () => {
    expect(STAGED.filter((id) => id in SKETCHES || !skills.has(id))).toEqual([])
  })

  it.each(Object.entries(SKETCHES))('draw %s for anyone, anywhere, and are gone soon', (_, sketch) => {
    for (const cast of [castAt(0, true), castAt(1, true), castAt(0, false), castAt(1, false, true)]) for (const target of [cast.target, cast.me]) {
      const { context, calls } = paper()
      const pool = createPool()
      const kit = new Kit({ ...cast, target }, ['#111111', '#222222', '#333333'], pool, { shake: () => {}, flash: () => {} }, true)
      kit.begin(sketch)
      for (let t = 0; t < LONGEST; t += 0.05) {
        kit.step(0.05)
        for (const layer of ['floor', 'back', 'front'] as const) kit.draw(context, layer)
      }
      expect(calls.length + pool.filter(({ alive }) => alive).length).toBeGreaterThan(5)
      expect(kit.over).toBe(true)
    }
  })
})
