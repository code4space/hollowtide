import { describe, expect, it } from 'vitest'
import type { AdventureView, IslandNodeView } from '@hollowtide/contracts'
import { learner, makeBattle, makeDuel, player } from '../../test/fixtures'
import { makeDeep, restless, settled } from '../deep/tests/deepView'
import { makeMill, makeWorker, pupil, second } from '../mill/tests/millView'
import { pickCall } from './call'

const node = (id: string, more: Partial<IslandNodeView> = {}): IslandNodeView => ({
  id, name: id, kind: 'battle', x: 0, y: 0, level: 9, exits: [], cleared: false, foes: null, bossRule: null, firstReward: null, story: [], weather: null, heat: null, bridges: [], ...more,
})
const adventure: AdventureView = {
  expedition: null,
  islands: [
    { id: 'drybell', name: 'Drybell Cay', tagline: '', levels: [1, 9], travelRule: null, unlocked: true, lockedBy: null, camps: [], completed: true, nodes: [] },
    {
      id: 'kiln', name: 'Kiln Row', tagline: '', levels: [10, 20], travelRule: null, unlocked: true, lockedBy: null, camps: ['Landing'], completed: false,
      nodes: [node('Side path'), node('Landing', { kind: 'camp', level: null, exits: ['Old oven'] }), node('Old oven', { level: 12 })],
    },
  ],
}

describe('pickCall', () => {
  it('puts an active fight first', () => {
    expect(pickCall({ player: learner([]), battle: makeBattle() }).testId).toBe('resume-battle')
  })

  it('puts a running duel before everything, because its clock runs', () => {
    expect(pickCall({ player, battle: makeBattle(), duel: makeDuel() })).toMatchObject({ to: '/duel/battle', title: 'Rowan' })
  })

  it('follows the guide while it runs', () => {
    expect(pickCall({ player: learner([], { to: '/encounter' }), adventure })).toMatchObject({
      to: '/encounter', place: 'encounter', kicker: 'Step 4 of 11', text: 'Win the first fight', tip: 'Go on.',
    })
    expect(pickCall({ player: learner([], { to: '/cove' }), adventure })).toMatchObject({ to: '/cove', place: null })
  })

  it('fetches whoever is done at the mill, but never talks over the guide', () => {
    const done = makeMill({ workers: [makeWorker(pupil, { ago: 9 })] })
    expect(pickCall({ player, adventure, mill: done })).toMatchObject({ to: '/mill', place: 'mill', title: 'Threadle is done', action: 'Bring home', picture: 'mill/view' })
    expect(pickCall({ player, adventure, mill: makeMill({ workers: [makeWorker(pupil, { ago: 9 }), makeWorker(second, { ago: 9 })] }) }).title).toBe('2 are done')
    expect(pickCall({ player, adventure, mill: makeMill({ workers: [makeWorker(pupil)] }) }).to).toBe('/adventure')
    expect(pickCall({ player: learner([]), adventure, mill: done }).testId).toBe('hub-lesson')
  })

  it('shows the island a step is about', () => {
    expect(pickCall({ player: learner([]), adventure })).toMatchObject({ title: 'A Landing', picture: 'battle/kiln' })
  })

  it('names the next island and what waits there', () => {
    expect(pickCall({ player, adventure })).toMatchObject({ to: '/adventure', title: 'Kiln Row', text: 'Ahead: Old oven, level 12', picture: 'battle/kiln' })
  })

  it('remembers where the crew went ashore', () => {
    const expedition = { id: 'e', islandId: 'kiln', nodeId: 'Landing', moves: [], choices: [], inBattle: false, team: [], wind: null, blocked: [], gauge: null, knack: null }
    expect(pickCall({ player, adventure: { ...adventure, expedition } })).toMatchObject({ title: 'Kiln Row', text: 'Waiting at Landing', action: 'Carry on' })
  })

  it('knows when the story is over', () => {
    expect(pickCall({ player: { ...player, storyFinished: true } })).toMatchObject({ to: '/adventure', kicker: 'The tide is back' })
  })

  it('looks under the islands once they are quiet', () => {
    const finished = { ...player, storyFinished: true }
    expect(pickCall({ player: finished, deep: makeDeep() })).toMatchObject({ to: '/deep/harrowhull', title: 'Harrowhull', place: 'deep' })
    expect(pickCall({ player: finished, deep: makeDeep({ sleepers: [settled], restless }) }).kicker).toBe('It cannot sleep')
    expect(pickCall({ player: finished, deep: makeDeep({ sleepers: [settled] }) }).to).toBe('/adventure')
    expect(pickCall({ player, adventure, deep: makeDeep() }).to).toBe('/adventure')
  })

  it('names the place of a dive that is not over', () => {
    expect(pickCall({ player, battle: makeBattle({ mode: 'deep' }) })).toMatchObject({ place: 'deep', kicker: 'The Undertow' })
  })

  it('leads back to a trial that is not over', () => {
    expect(pickCall({ player, battle: makeBattle({ mode: 'trial' }) })).toMatchObject({ picture: 'battle/stillwater', kicker: 'The Reflection', testId: 'resume-battle' })
  })

  it('still knows the way when the islands did not load', () => {
    expect(pickCall({ player })).toMatchObject({ to: '/adventure', title: 'The islands' })
  })
})
