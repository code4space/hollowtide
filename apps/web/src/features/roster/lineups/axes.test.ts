import { describe, expect, it } from 'vitest'
import { makeAxes } from '../../../test/lineups'
import { AXES, AXIS_IDS, differencesOf, pipsOf, shiftOf } from './axes'

const side = (name: string, patch: Parameters<typeof makeAxes>[0]) => ({ name, axes: makeAxes(patch) })

describe('the shape of a team in words', () => {
  it('names the three that differ most, the largest first', () => {
    const words = differencesOf(side('First Light', { burst: 95, staying: 20, tempo: 70, reach: 56 }), side('Your team', { momentum: 60 }))
    expect(words.map(({ id }) => id)).toEqual(['burst', 'staying', 'tempo'])
    expect(words.map(({ text }) => text)).toEqual(['First Light hits far harder early.', 'Your team stands longer.', 'First Light acts sooner.'])
  })
  it('keeps quiet about what nobody would notice', () => {
    expect(differencesOf(side('One', {}), side('Two', { burst: 54 }))).toEqual([])
  })
  it('says what the last change did', () => {
    expect(shiftOf(makeAxes(), makeAxes({ burst: 80, staying: 30 }))).toBe('Now it hits harder early, but less of "Stays up".')
    expect(shiftOf(makeAxes(), makeAxes({ staying: 30 }))).toBe('Now it has less of "Stays up".')
    expect(shiftOf(makeAxes(), makeAxes())).toBeNull()
  })
  it('stays on its scale', () => expect([-5, 0, 44, 100, 140].map(pipsOf)).toEqual([0, 0, 4, 10, 10]))
  it('never talks in numbers or long dashes', () => {
    for (const id of AXIS_IDS) for (const words of Object.values(AXES[id])) expect(words).not.toMatch(/\u2014|%/)
  })
})
