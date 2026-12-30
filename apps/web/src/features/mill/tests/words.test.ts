import { describe, expect, it } from 'vitest'
import { ceilingWords, KEEPS, levelWords, nothingToLearn, timeWords, WELCOME } from '../words'
import { pupil, teacher } from './millView'

const MINUTE = 60_000

describe('the words of the mill', () => {
  it.each([
    [0, 'any moment now'], [90_000, 'a minute or so'], [5 * MINUTE, 'a few minutes'], [23 * MINUTE, 'about 25 minutes'], [49 * MINUTE, 'about 50 minutes'],
    [55 * MINUTE, 'about an hour'], [100 * MINUTE, 'about 2 hours'], [8 * 60 * MINUTE, 'about 8 hours'],
  ])('tells %i milliseconds as people do', (ms, words) => expect(timeWords(ms)).toBe(words))

  it('says who stands at the ceiling', () => {
    expect(ceilingWords(pupil, teacher, 33)).toBe('Stops at level 33: that is as much as Krakenopy can show it.')
    expect(ceilingWords({ ...pupil, levelCap: 30, star: 1 }, teacher, 30)).toBe('Stops at level 30: beyond that it needs another star.')
  })

  it('says why there is nothing left to learn', () => {
    expect(nothingToLearn({ ...pupil, level: 33 }, teacher)).toBe('It knows everything Krakenopy could show it.')
    expect(nothingToLearn({ ...pupil, level: 40 }, teacher)).toBe('Nobody at home knows more than it does.')
    expect(nothingToLearn({ ...pupil, level: 30, levelCap: 30, star: 1 }, teacher)).toBe('It has learned all it can with 1 star.')
    expect(nothingToLearn(pupil, null)).toBe('Nobody is left who could show it more.')
  })

  it('names the levels, and what stays after an early call', () => {
    expect(levelWords(3, 7)).toBe('level 3 to 7')
    expect(levelWords(3, 3)).toBe('still level 3')
    expect(KEEPS.wheel(120)).toContain('keeps the 120 experience')
    expect(KEEPS.wheel(0)).toContain('come home with nothing')
    expect(KEEPS.errands(0)).toContain('without treats or dust')
  })

  it('greets in three short lines', () => {
    expect(WELCOME).toHaveLength(3)
    for (const line of WELCOME) expect(line.length).toBeLessThan(130)
  })
})
