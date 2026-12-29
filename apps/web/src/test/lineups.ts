import type { AxisId, DryRunView, LineupsView, LineupView, StrategyId } from '@hollowtide/contracts'
import { crowd } from './crew'

export const makeAxes = (patch: Partial<Record<AxisId, number>> = {}): Record<AxisId, number> => ({ burst: 50, staying: 50, control: 50, tempo: 50, reach: 50, momentum: 50, ...patch })
const member = (creatureId: string, job: string, why: string) => ({ creatureId, job, why })

export const makeLineup = (strategy: StrategyId, name: string, patch: Partial<LineupView> = {}): LineupView => ({
  strategy, name, idea: 'One of each role, few holes.',
  plan: ['Let Dell draw the hits.', 'Heal before it hurts.', 'Finish with Ash.'],
  members: [member('a', 'Finisher', 'Hits hardest of all.'), member('d', 'Wall', 'Draws the hits.'), member('c', 'Healer', 'Keeps the others up.')],
  synergies: [
    { kind: 'bonus', icon: null, name: 'Full Crew', text: 'All stats +8%.', who: ['a', 'd', 'c'] },
    { kind: 'reaction', icon: 'wildfire', name: 'Wildfire', text: 'Cob leaves a burn, Ash sets it off.', who: ['a', 'c'] },
  ],
  strengths: ['Few holes to aim at'], weaknesses: ['No quick end'], counters: ['Poison wears it down. Swap Dell for Bay then.'],
  axes: makeAxes({ staying: 80, burst: 40 }), commands: [{ id: 'mend', name: 'Mend', why: 'Buys Cob a turn.' }],
  against: { score: 70, text: 'Stands well here.' }, upgrades: [], lacks: null, ...patch,
})

const BURST = makeLineup('burst', 'First Light', {
  idea: 'Win before round three.', members: [member('a', 'Opener', 'Moves first.'), member('b', 'Second blow', 'Follows at once.'), member('d', 'Shield', 'Buys one round.')],
  axes: makeAxes({ burst: 90, staying: 20, tempo: 75 }), against: { score: 45, text: 'A coin toss.' },
  upgrades: [
    { place: 1, leaves: { id: 'b', name: 'Bay' }, joins: { id: 'b2', species: crowd[4]!.species }, when: 'now', why: 'Hits a little harder.', needs: null },
    { place: 2, leaves: { id: 'd', name: 'Dell' }, joins: { id: 'c', species: crowd[2]!.species }, when: 'grow', why: 'Heals between blows.', needs: 'Level 20' },
  ],
  lacks: 'Somebody who breaks Guard.',
})
export const makeLineups = (patch: Partial<LineupsView> = {}): LineupsView => ({
  lineups: [makeLineup('balanced', 'Even Keel'), BURST, makeLineup('sustain', 'Long Haul', { idea: 'Never fall, never hurry.', against: null })],
  saved: [], slots: 6, picks: [{ strategy: 'burst', why: 'They are slow, so be quick.' }], ...patch,
})
export const makeDryRun = (patch: Partial<DryRunView> = {}): DryRunView => ({
  fights: 12, won: 8, rounds: 5.4, falls: [{ id: 'c', name: 'Cob', share: 0.25 }], text: 'Wins more often than not.', advice: 'Shield Cob in round two.', ...patch,
})
