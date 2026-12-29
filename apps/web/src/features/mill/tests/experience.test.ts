import { describe, expect, it } from 'vitest'
import { fromApi } from '../../../test/realFights'
import { copiesThatHelp, expToNext, learn, paceOf, roomFor, standAt, totalOf } from '../experience'
import { pupil } from './millView'

describe('experience', () => {
  it('follows the curve of the server', async () => {
    const stats = await fromApi<{ expToNext: (level: number) => number }>('engine/stats.ts')
    for (let level = 1; level < 150; level++) expect(expToNext(level)).toBe(stats.expToNext(level))
  })

  it('finds its way back from a total', () => {
    for (const at of [{ level: 1, exp: 0 }, { level: 7, exp: 12 }, { level: 42, exp: expToNext(42) - 1 }]) expect(standAt(totalOf(at))).toEqual(at)
  })

  it('stops exactly where the teacher stands', () => {
    const room = roomFor(pupil, 5)
    expect(room).toBe(expToNext(3) + expToNext(4) - pupil.exp)
    expect(learn(pupil, 5, 10_000)).toEqual({ level: 5, exp: 0, gained: room, capped: true })
    expect(learn(pupil, 5, room)).toMatchObject({ level: 5, capped: false })
  })

  it('stops at the stars it has, and teaches nobody who knows more', () => {
    expect(learn({ ...pupil, levelCap: 4 }, 33, 10_000).level).toBe(4)
    expect(roomFor({ ...pupil, level: 9 }, 5)).toBe(0)
  })

  it('wastes no book: only the thinnest may run a little over', () => {
    expect(copiesThatHelp('notes', 150, 310)).toBe(3)
    expect(copiesThatHelp('log', 700, 1500)).toBe(2)
    expect(copiesThatHelp('memoir', 3000, 2999)).toBe(0)
    expect(copiesThatHelp('notes', 150, 0)).toBe(0)
  })

  it('goes faster for a family that studies quickly', () => {
    expect(paceOf(pupil)).toBe(1)
    expect(paceOf({ mastery: { family: 1, rank: 4, echoes: 0 } })).toBe(1.25)
  })
})
