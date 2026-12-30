import { describe, expect, it } from 'vitest'
import { ROSTER } from '../../../../../../../api/src/content/roster'
import { skillsFor, ultimateOf } from '../../../../../../../api/src/content/skills'
import { SLEEPERS } from '../../../../../../../api/src/content/sleepers'
import { castAt, paper } from '../../../../../test/stage'
import { createPool } from '../../particles'
import { STAGED } from '../../signatures'
import type { Cast } from '../cast'
import { Kit } from '../kit'
import { SKETCHES } from '.'
import { REED_SKILLS, STAIR_SKILLS } from './arrivals-1'
import { POUCH_SKILLS, SONG_SKILLS, WIRE_SKILLS } from './arrivals-2'
import { struck, volley, type Sketch } from './shared'

const LONGEST = 1.1
const moves = SLEEPERS.flatMap((sleeper) => Object.values(sleeper.moves).map(({ skill }) => skill)).filter(({ style }) => style !== 'ultimate')
// An ultimate that strikes again on a later turn comes back as a plain move
const later = ROSTER.filter(({ source }) => source !== 'part').map((species) => ultimateOf(species)).filter(({ effects }) => effects.some(({ kind }) => kind === 'later')).map(({ id }) => id)
const skills = new Set([...ROSTER.flatMap((species) => skillsFor(species)), ...moves].map(({ id }) => id))

function drawn(sketch: Sketch, cast: Cast) {
  const { context, calls } = paper()
  const pool = createPool()
  const kit = new Kit(cast, ['#111111', '#222222', '#333333'], pool, { shake: () => {}, flash: () => {} }, true)
  kit.begin(sketch)
  for (let t = 0; t < LONGEST; t += 0.05) {
    kit.step(0.05)
    for (const layer of ['floor', 'back', 'front'] as const) kit.draw(context, layer)
  }
  return { marks: calls.length + pool.filter(({ alive }) => alive).length, over: kit.over, calls }
}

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
      const { marks, over } = drawn(sketch, { ...cast, target })
      expect(marks).toBeGreaterThan(5)
      expect(over).toBe(true)
    }
  })

  const arrivals = { ...REED_SKILLS, ...STAIR_SKILLS, ...WIRE_SKILLS, ...SONG_SKILLS, ...POUCH_SKILLS }
  it.each(Object.entries(arrivals))('draw %s at the pace of its numbers, however many there are', (_, sketch) => {
    const cast = castAt(0, true)
    for (const [first, step] of [[0.05, 0.06], [0.44, 0.09], [0.33, 0.45]] as const) {
      const blows = [0, 1, 2, 1, 0].map((foe, i) => ({ body: cast.foes[foe]!, at: first + i * step }))
      const { marks, over } = drawn(sketch, { ...cast, blows, held: 9 })
      expect(marks).toBeGreaterThan(5)
      expect(over).toBe(true)
    }
  })

  it('has one picture for taking aim and another for the shot', () => {
    const cast = castAt(0, true)
    const [aims, lands] = [drawn(SKETCHES.longShot!, cast), drawn(SKETCHES.longShot!, { ...cast, blows: [{ body: cast.target, at: 0.39 }] })]
    expect(lands.calls).not.toEqual(aims.calls)
  })
})

describe('blows', () => {
  const kitOf = (cast: Cast) => new Kit(cast, ['#111111', '#222222', '#333333'], createPool(), { shake: () => {}, flash: () => {} }, true)
  const cast = castAt(0, true)
  it('land where and when the numbers say', () => {
    const blows = [{ body: cast.foes[2]!, at: 0.3 }, { body: cast.foes[0]!, at: 0.4 }]
    expect(struck(kitOf({ ...cast, blows }), 0.28).map(({ at }) => at)).toEqual([0.4, 0.28 + 0.05, 0.3])
    expect(volley(kitOf({ ...cast, blows }), 5, 0.39, 0.1)).toEqual(blows)
  })
  it('have a rhythm of their own when nobody knows', () => {
    expect(volley(kitOf(cast), 3, 0.2, 0.1).map(({ at }) => at)).toEqual([0.2, 0.2 + 0.1, 0.2 + 0.2])
  })
  it('close up when they come too late to be drawn, and none is missing', () => {
    const late = [0.3, 0.9, 1.4].map((at) => ({ body: cast.target, at }))
    const times = volley(kitOf({ ...cast, blows: late }), 3, 0.3, 0.1).map(({ at }) => at)
    expect(times[0]).toBe(0.3)
    expect(times[1]).toBeCloseTo(0.76)
    expect(times[2]).toBeCloseTo(0.86)
  })
})
