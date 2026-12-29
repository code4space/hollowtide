import { and, eq, lt, ne, sql } from 'drizzle-orm';
import type { ClaimResult, GoalView, JournalView } from '@hollowtide/contracts';
import { findGoal, GOALS, LASTING, type Goal } from '../../content/goals.js';
import { speciesNamed, spriteOf } from '../../content/species.js';
import { SLEEPERS } from '../../content/sleepers.js';
import { TITLES, titleName } from '../../content/titles.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { counters, goalClaims, players } from '../../db/schema.js';
import { grantReward, type Amounts } from '../../economy/ledger.js';
import { conflict, notFound, rejected } from '../../http/errors.js';
import { addCreature } from '../roster/join.js';
import { viewOf as creatureViewOf } from '../roster/service.js';
import { dateBefore } from './calendar.js';
import { count } from './counters.js';
import { dailiesOf, weekliesOf } from './rota.js';
import { inPeriod, loadSnapshot, type Snapshot } from './snapshot.js';

const KEEP_DAYS = 14;
const alreadyClaimed = () => conflict('already_claimed', 'You already collected this reward');

const periodOf = ({ kind }: Goal, { day, week }: Snapshot) => (kind === 'daily' ? day.id : kind === 'weekly' ? week.id : '');
const isClaimed = (goal: Goal, snapshot: Snapshot) => snapshot.claimed.has(inPeriod(goal.id, periodOf(goal, snapshot)));
const reachedOn = (goal: Goal, snapshot: Snapshot): number =>
  (typeof goal.measure === 'function' ? goal.measure(snapshot.facts) : snapshot.counts.get(inPeriod(goal.measure, periodOf(goal, snapshot))) ?? 0);
const progressOf = (goal: Goal, snapshot: Snapshot) => Math.min(goal.target, reachedOn(goal, snapshot));
const rewardOf = (goal: Goal, snapshot: Snapshot): Amounts =>
  (goal.each ? Object.fromEntries(Object.entries(goal.reward).map(([resource, amount]) => [resource, amount * Math.max(1, reachedOn(goal, snapshot))])) : goal.reward);
function stateOf(goal: Goal, snapshot: Snapshot): GoalView['state'] {
  if (isClaimed(goal, snapshot)) return 'claimed';
  return progressOf(goal, snapshot) >= goal.target ? 'ready' : 'active';
}

// A ladder shows one step at a time
function isOpen(goal: Goal, snapshot: Snapshot): boolean {
  const climbedPast = goal.step && goal.step.at < goal.step.of && isClaimed(goal, snapshot);
  const nothingDue = goal.each && reachedOn(goal, snapshot) === 0;
  return !climbedPast && !nothingDue && (!goal.needs || snapshot.claimed.has(inPeriod(goal.needs, '')));
}
const openGoals = (snapshot: Snapshot) => [...LASTING.filter((goal) => isOpen(goal, snapshot)), ...dailiesOf(snapshot.day), ...weekliesOf(snapshot.week)];
const earnedTitles = (snapshot: Snapshot) => [...titlesBelow(snapshot), ...GOALS.flatMap((goal) => (goal.titleReward && isClaimed(goal, snapshot) ? [goal.titleReward] : []))];
const titlesBelow = ({ facts }: Snapshot) => SLEEPERS.flatMap(({ id, depths }) => Object.values(depths).slice(0, facts.depth(id)).map(({ title }) => title));

function goalView(goal: Goal, snapshot: Snapshot): GoalView {
  const { id, kind, topic, title, text, target, titleReward, step, familiar } = goal;
  const state = stateOf(goal, snapshot);
  return {
    id, kind, topic, title, text, target, reward: rewardOf(goal, snapshot), state, step: step ?? null,
    progress: state === 'claimed' ? target : progressOf(goal, snapshot), titleReward: titleName(titleReward ?? null),
    familiar: familiar ? { name: familiar, sprite: spriteOf(speciesNamed(familiar)) } : null,
  };
}
const viewOf = (snapshot: Snapshot, titleId = snapshot.titleId): JournalView => ({
  goals: openGoals(snapshot).map((goal) => goalView(goal, snapshot)), dailyEndsAt: snapshot.day.endsAt, weeklyEndsAt: snapshot.week.endsAt,
  titles: earnedTitles(snapshot).map((id) => ({ id, name: TITLES[id] })), titleId,
});

export const journalView = async (db: Db | Tx, playerId: string): Promise<JournalView> => viewOf(await loadSnapshot(db, playerId));

export const claimGoal = (db: Db, playerId: string, goalId: string): Promise<ClaimResult> => withPlayer(db, playerId, async (tx) => {
  const goal = findGoal(goalId);
  if (!goal) throw notFound('Nobody posted that mission');
  const snapshot = await loadSnapshot(tx, playerId);
  if (isClaimed(goal, snapshot)) throw alreadyClaimed();
  if (!openGoals(snapshot).includes(goal)) throw rejected('goal_not_active', 'That mission is not on the board right now');
  if (stateOf(goal, snapshot) !== 'ready') throw rejected('goal_not_finished', 'That mission is not finished yet');
  const period = periodOf(goal, snapshot);
  await tx.insert(goalClaims).values({ playerId, goalId, period });
  const reward = rewardOf(goal, snapshot);
  if (!(await grantReward(tx, playerId, reward, 'goal', `goal:${goalId}:${period}`))) throw alreadyClaimed();
  await count(tx, playerId, { goalsClaimed: 1 });
  const joined = goal.familiar ? await addCreature(tx, playerId, speciesNamed(goal.familiar).id, `goal:${goalId}`) : null;
  await sweep(tx, playerId, snapshot.now);
  snapshot.claimed.add(inPeriod(goalId, period));
  return { journal: viewOf(snapshot), balances: reward, familiar: joined && await creatureViewOf(tx, joined.creature) };
});

// Drops days and weeks long gone
async function sweep(tx: Tx, playerId: string, now: Date) {
  const cutoff = dateBefore(now, KEEP_DAYS);
  for (const table of [counters, goalClaims]) {
    await tx.delete(table).where(and(eq(table.playerId, playerId), ne(table.period, ''), lt(sql`right(${table.period}, 10)`, cutoff)));
  }
}

export const setTitle = (db: Db, playerId: string, titleId: string | null): Promise<JournalView> => withPlayer(db, playerId, async (tx) => {
  const snapshot = await loadSnapshot(tx, playerId);
  if (titleId !== null && !earnedTitles(snapshot).some((earned) => earned === titleId)) throw rejected('title_not_earned', 'You have not earned that title');
  await tx.update(players).set({ titleId }).where(eq(players.id, playerId));
  return viewOf(snapshot, titleId);
});

// Feeds the badge on the home screen
export const goalsReady = (snapshot: Snapshot) => openGoals(snapshot).filter((goal) => stateOf(goal, snapshot) === 'ready').length;
