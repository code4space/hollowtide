import type { Counter } from '../../modules/journal/counters.js';
import { AMBER_FINDS } from '../amber.js';
import type { Facts, Goal } from '../goals.js';
import { ISLANDS } from '../islands.js';
import { SLEEPERS } from '../sleepers.js';
import { BOSS_EVERY } from '../tower.js';

// Amber for what was done before there was any
const owed = (done: (facts: Facts) => number, paid: Counter) => (facts: Facts) => Math.max(0, done(facts) - facts.tally(paid));
const DEBTS: Pick<Goal, 'id' | 'topic' | 'title' | 'text' | 'measure'>[] = [
  {
    id: 'debt-wardens', topic: 'explore', title: 'The Sea Pays Its Debts',
    text: 'You put Wardens to rest before the sea knew how to say thank you. It has been practising.',
    measure: owed(({ finished }) => ISLANDS.filter(({ id }) => finished(id)).length, AMBER_FINDS.warden),
  },
  {
    id: 'debt-sleepers', topic: 'explore', title: 'Owed From Below',
    text: 'Wherever you put a Sleeper back to bed, something was left glowing in the dark. The tide has brought it up, all at once.',
    measure: owed(({ depth }) => SLEEPERS.reduce((sum, { id }) => sum + depth(id), 0), AMBER_FINDS.depth),
  },
  {
    id: 'debt-spire', topic: 'tower', title: 'Swept Off the Landings',
    text: 'Moth has swept the landings where you beat the big ones. What was lying there is yours, and it glows.',
    measure: owed(({ towerBest }) => Math.floor(towerBest / BOSS_EVERY), AMBER_FINDS.spire),
  },
];
export const DEBT_GOALS: Goal[] = DEBTS.map((debt) => ({ ...debt, kind: 'side', target: 1, reward: { amber: 1 }, each: true }));
