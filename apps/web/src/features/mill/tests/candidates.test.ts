import { describe, expect, it } from 'vitest'
import { bestOf, candidatesFor, teacherOf, type Household } from '../candidates'
import { EXCUSES } from '../words'
import { household as crew, pupil, second, teacher } from './millView'

const home: Household = { crew, team: ['t'], busy: new Map() }
const namesOf = (program: Parameters<typeof candidatesFor>[0], from: Household = home, wanted: Parameters<typeof candidatesFor>[2] = null) => candidatesFor(program, from, wanted).map(({ creature }) => creature.species.name)

describe('who should go', () => {
  it('puts whoever learns most first, and whoever learns nothing last', () => {
    expect(namesOf('wheel')[0]).toBe('Threadle')
    const last = candidatesFor('wheel', home).at(-1)!
    expect(last).toMatchObject({ creature: { id: 't' }, reason: { short: 'Knows it all' } })
  })

  it('looks for the wanted element first when there are errands', () => {
    expect(namesOf('errands', home, 'frost')[0]).toBe('Yaklet')
  })

  it('sends a family without mastery to the songs first', () => {
    const wise = crew.map((one) => (one.id === 'q' ? one : { ...one, mastery: { ...one.mastery, rank: 2 as const } }))
    expect(namesOf('songs', { ...home, crew: wise })[0]).toBe('Yaklet')
  })

  it('tells why the others cannot go', () => {
    const out = candidatesFor('wheel', { ...home, busy: new Map([['p', EXCUSES.ashore]]) })
    expect(out.find(({ creature }) => creature.id === 'p')).toMatchObject({ reason: EXCUSES.ashore })
    expect(bestOf(out)!.creature.id).not.toBe('p')
  })

  it('takes nobody out of the team by itself, unless nobody else is there', () => {
    expect(bestOf(candidatesFor('wheel', { ...home, team: ['p'] }))!.creature.id).not.toBe('p')
    expect(bestOf(candidatesFor('wheel', { crew: [teacher, pupil], team: ['p', 't'], busy: new Map() }))!.creature.id).toBe('p')
    expect(bestOf([])).toBeNull()
  })

  it('never counts somebody at the mill as a teacher, nor the learner itself', () => {
    expect(teacherOf(crew)!.id).toBe('t')
    expect(teacherOf(crew, 't')!.id).toBe('q')
    expect(teacherOf([{ ...teacher, awayUntil: '2030-01-01T00:00:00.000Z' }, second, pupil], 'p')!.id).toBe('q')
  })
})
