import { describe, expect, it } from 'vitest'
import type { Feature } from '@hollowtide/contracts'
import { guideFor, learner, player } from '../../test/fixtures'
import { makeDeep, makeSleeper, restless, settled } from '../deep/tests/deepView'
import { makeMill, makeWorker, pupil, second } from '../mill/tests/millView'
import { destinationsFor } from './destinations'

const OPEN: Feature[] = ['cove', 'harbour', 'adventure', 'encounter']
const newcomer = learner(OPEN)
const { locks } = guideFor(newcomer)
const sights = (...args: Parameters<typeof destinationsFor>) => Object.fromEntries(destinationsFor(...args).flatMap(({ places }) => places).map((place) => [place.place, place]))

describe('places at the harbour', () => {
  it('are all open to an old hand', () => {
    expect(new Set(Object.values(sights(player)).map(({ state }) => state))).toEqual(new Set(['open']))
  })

  it('stay in view while locked, and say what opens them', () => {
    const { tower, adventure } = sights(newcomer, { locks })
    expect(tower).toMatchObject({ state: 'locked', opensWith: 'Win the first fight', note: 'Opens next' })
    expect(adventure!.state).toBe('open')
  })

  it('tell what comes later from what comes next', () => {
    const later = guideFor(newcomer, 'Something further on').locks
    expect(sights(newcomer, { locks: later }).tower!.note).toBe('Opens later')
  })

  it('carry no badge behind a lock', () => {
    const eager = { ...newcomer, goalsReady: 4 }
    expect(sights(eager, { callers: 2 }).journal!.badge).toBeUndefined()
    expect(sights({ ...player, goalsReady: 4 }).journal!.badge).toMatchObject({ count: 4 })
  })

  it('tell of whoever woke up below', () => {
    const note = (deep: ReturnType<typeof makeDeep>) => sights(player, { deep }).deep!
    expect(note(makeDeep())).toMatchObject({ note: 'Somebody woke up', badge: { count: 1 } })
    expect(note(makeDeep({ sleepers: [settled], restless }))).toMatchObject({ note: 'One cannot sleep', badge: { count: 0 } })
    expect(note(makeDeep({ sleepers: [makeSleeper({ tries: 1 })] }))).toMatchObject({ note: 'Bosses below', badge: { count: 0 } })
  })

  it('count whoever is done at the mill', () => {
    const mill = (...workers: ReturnType<typeof makeWorker>[]) => sights(player, { mill: makeMill({ workers }) }).mill!
    expect(mill()).toMatchObject({ note: 'Nobody at work', badge: { count: 0 } })
    expect(mill(makeWorker(pupil))).toMatchObject({ note: '1 at work', badge: { count: 0 } })
    expect(mill(makeWorker(pupil), makeWorker(second, { ago: 9 }))).toMatchObject({ note: 'Work is done', badge: { count: 1 } })
  })

  it('light up until the first visit', () => {
    expect(sights(newcomer, { visited: ['adventure'] })).toMatchObject({ adventure: { state: 'open' }, encounter: { state: 'new' } })
  })

  it('keep the lid on until their news has been told', () => {
    expect(sights(newcomer, { visited: ['adventure'], seen: ['adventure'] }).encounter).toMatchObject({ state: 'new', told: false })
    expect(sights(newcomer, { visited: ['adventure'], seen: ['adventure', 'encounter'] }).encounter!.told).toBe(true)
  })
})
