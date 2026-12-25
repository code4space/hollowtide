import { describe, expect, it } from 'vitest'
import type { AdventureView, IslandNodeView, JourneyStepView } from '@hollowtide/contracts'
import { makeBattle, makeDuel, player } from '../../test/fixtures'
import { pickCall } from './call'

const learning = (step: Partial<JourneyStepView>) => ({
  ...player,
  journey: { open: [], step: { id: 'x', at: 5, of: 11, title: 'A Step', task: 'Do it', tip: 'Go on.', to: '/encounter', progress: 1, target: 2, ...step } },
})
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
    expect(pickCall({ player: learning({}), battle: makeBattle() }).testId).toBe('resume-battle')
  })

  it('puts a running duel before everything, because its clock runs', () => {
    expect(pickCall({ player, battle: makeBattle(), duel: makeDuel() })).toMatchObject({ to: '/duel/battle', title: 'Rowan' })
  })

  it('follows the guide while it runs', () => {
    expect(pickCall({ player: learning({}), adventure })).toMatchObject({ to: '/encounter', place: 'encounter', kicker: 'Step 5 of 11', text: 'Do it', tip: 'Go on.' })
    expect(pickCall({ player: learning({ to: '/cove' }), adventure })).toMatchObject({ to: '/cove', place: null })
  })

  it('shows the island a step is about', () => {
    expect(pickCall({ player: learning({ to: '/adventure' }), adventure })).toMatchObject({ title: 'A Step', picture: 'battle/kiln' })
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

  it('still knows the way when the islands did not load', () => {
    expect(pickCall({ player })).toMatchObject({ to: '/adventure', title: 'The islands' })
  })
})
