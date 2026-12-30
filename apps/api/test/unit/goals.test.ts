import { describe, expect, it } from 'vitest';
import { MOON_CHARM_CHANCE, WIN_REWARDS } from '../../src/content/economy.js';
import { DAILY, DAILY_EASY, WEEKLY, WEEKLY_BIG } from '../../src/content/goals/rotating.js';
import { MISSIONS } from '../../src/content/goals/missions.js';
import { LADDERS } from '../../src/content/goals/ladders.js';
import { DEBT_GOALS } from '../../src/content/goals/debts.js';
import { HOLLOW_GOALS } from '../../src/content/goals/hollows.js';
import { SIDE } from '../../src/content/goals/side.js';
import { STORY } from '../../src/content/goals/story.js';
import { findGoal, GOALS, LASTING, type Facts, type Goal } from '../../src/content/goals.js';
import { LANDMARKS } from '../../src/content/cove.js';
import { ISLANDS } from '../../src/content/islands.js';
import { SPECIES, speciesNamed } from '../../src/content/species.js';
import { SLEEPERS } from '../../src/content/sleepers.js';
import { TITLES, titleName } from '../../src/content/titles.js';
import type { Resource } from '@hollowtide/contracts';
import type { Amounts } from '../../src/economy/ledger.js';
import { dateBefore, dayOf, weekOf } from '../../src/modules/journal/calendar.js';
import { dailiesOf, weekliesOf } from '../../src/modules/journal/rota.js';

const EM_DASH = '\u2014';
const DAY = 86_400_000;
const START = Date.UTC(2026, 11, 20);
const days = Array.from({ length: 400 }, (_, i) => dayOf(new Date(START + i * DAY)));
const weeks = Array.from({ length: 60 }, (_, i) => weekOf(new Date(START + i * 7 * DAY)));
const idsOf = (goals: Goal[]) => goals.map(({ id }) => id);

describe('the catalogue', () => {
  it('has unique, valid ids', () => {
    expect(new Set(idsOf(GOALS)).size).toBe(GOALS.length);
    for (const { id } of GOALS) expect(id).toMatch(/^[a-z0-9-]{1,40}$/);
    for (const id of Object.keys(TITLES)) expect(id).toMatch(/^[a-z0-9-]{1,40}$/);
  });
  it('asks for and pays whole, positive amounts', () => {
    for (const goal of GOALS) {
      const amounts = Object.values(goal.reward);
      expect(amounts.length, goal.id).toBeGreaterThan(0);
      for (const amount of [goal.target, ...amounts]) expect(Number.isInteger(amount) && amount > 0, goal.id).toBe(true);
    }
  });
  it('only waits for goals that stay claimed, and never in a circle', () => {
    for (const goal of GOALS) {
      const chain = new Set<string>();
      for (let current: Goal | undefined = goal; current; current = current.needs ? findGoal(current.needs) : undefined) {
        expect(chain.has(current.id), goal.id).toBe(false);
        chain.add(current.id);
        if (current.needs) expect(LASTING.map(({ id }) => id)).toContain(current.needs);
      }
    }
  });
  it('lets every title be earned once', () => {
    const earned = [...GOALS.flatMap(({ titleReward }) => titleReward ?? []), ...SLEEPERS.flatMap(({ depths }) => Object.values(depths).map(({ title }) => title))];
    expect([...earned].sort()).toEqual(Object.keys(TITLES).sort());
    expect(earned.every((id) => titleName(id))).toBe(true);
    expect([titleName('admin'), titleName('constructor'), titleName(null)]).toEqual([null, null, null]);
  });
  it('names the number it counts to', () => {
    for (const goal of [...DAILY_EASY, ...DAILY, ...WEEKLY_BIG, ...WEEKLY, ...LADDERS]) {
      if (goal.id !== 'daily-skill') expect(goal.text, goal.id).toContain(goal.target.toLocaleString('en-US'));
    }
  });
  it('writes short texts without an em dash', () => {
    for (const { id, title, text } of GOALS) {
      expect(`${title}${text}`, id).not.toContain(EM_DASH);
      expect(title.length, id).toBeLessThanOrEqual(30);
      expect(text.length, id).toBeLessThanOrEqual(170);
    }
    for (const name of Object.values(TITLES)) {
      expect(name).not.toContain(EM_DASH);
      expect(name.split(' ').length).toBeLessThanOrEqual(3);
    }
  });
  it('climbs each ladder in steps that get harder', () => {
    for (const goal of LADDERS) {
      const { at, of } = goal.step!;
      expect([3, 4]).toContain(of);
      if (at === 1) { if (goal.needs) expect(findGoal(goal.needs)?.kind, goal.id).toBe('story'); continue; }
      expect(findGoal(goal.needs!)!.step).toEqual({ at: at - 1, of });
      expect(findGoal(goal.needs!)!.target).toBeLessThan(goal.target);
    }
  });
});

describe('what can be reached', () => {
  const everything: Facts = {
    granted: [],
    kin: SPECIES, owned: SPECIES, winners: SPECIES, met: new Set(SPECIES.map(({ id }) => id)), knowledge: () => 4, topLevel: 150, topStar: 5, topSignature: 5, towerBest: 100, secrets: ISLANDS.flatMap(({ nodes }) => nodes).filter(({ hidden }) => hidden).length,
    places: (id) => ISLANDS.find((island) => island.id === id)?.nodes.length ?? 0,
    camps: (id) => ISLANDS.find((island) => island.id === id)?.nodes.filter(({ kind }) => kind === 'camp').length ?? 0,
    finished: (id) => ISLANDS.some((island) => island.id === id),
    raised: 40, mastery: 200, visited: () => true,
    // Nothing is owed to somebody who was paid each time
    tally: (counter) => (counter.startsWith('amber') ? 0 : Infinity), cared: () => Infinity, landmarks: Object.keys(LANDMARKS), found: () => true, bonds: () => SPECIES.length, practised: () => true, depth: () => 3, feats: SLEEPERS.flatMap(({ feats }) => feats.map(({ id }) => id)),
  };
  const byFacts = LASTING.filter(({ measure }) => typeof measure === 'function');
  const reached = ({ measure, target }: Goal) => typeof measure === 'function' && measure(everything) >= target;
  it('can finish every goal that looks at the player and at Drybell', () => {
    const elsewhere = (id: string) => (id.startsWith('story') && !id.includes('drybell')) || id.startsWith('ladder-secrets');
    expect(idsOf(byFacts.filter((goal) => !elsewhere(goal.id) && !reached(goal)))).toEqual([]);
  });
  it.runIf(ISLANDS.length === 5)('can finish the story and find every secret', () => {
    expect(idsOf(byFacts.filter((goal) => !reached(goal)))).toEqual([]);
  });
});

describe('the hollows', () => {
  const [visit, some, all] = ['glade', 'stair', 'orrery'].map((place) => HOLLOW_GOALS.filter(({ id }) => id.startsWith(`hollow-${place}-`)))[1]!;
  const having = (...names: string[]) => ({ kin: names.map(speciesNamed), visited: () => false }) as unknown as Facts;
  const reachedBy = ({ measure }: Goal, facts: Facts) => (measure as (facts: Facts) => number)(facts);
  it('names the number of families it asks for', () => {
    for (const { id, step, text, target } of HOLLOW_GOALS) if (step!.at > 1) expect(text, id).toContain(`${target} families`);
  });
  it('counts a family once, in any of its forms', () => {
    expect(reachedBy(some!, having('Aspicle', 'Cobrrra', 'Dewmote', 'Sporrow'))).toBe(2);
    expect(reachedBy(all!, having('Aspicle', 'Cobrrra', 'Dewmote', 'Sporrow'))).toBe(1);
  });
  it('asks to be there once', () => {
    expect(reachedBy(visit!, { visited: (place: string) => place === 'stair' } as unknown as Facts)).toBe(1);
  });
});

describe('what the sea owes', () => {
  const [wardens, sleepers, spire] = DEBT_GOALS.map(({ measure }) => measure as (facts: Facts) => number);
  const save = (values: Partial<Facts>) => ({ finished: () => false, depth: () => 0, towerBest: 0, tally: () => 0, ...values }) as Facts;
  it('is one for each Warden, each depth and each landing of an older save', () => {
    const old = save({ finished: (id) => ['drybell', 'lanternmire'].includes(id), depth: (id) => (id === SLEEPERS[0]!.id ? 3 : 0), towerBest: 34 });
    expect([wardens!(old), sleepers!(old), spire!(old)]).toEqual([2, 3, 3]);
  });
  it('is nothing for what was paid at once', () => {
    const paid = save({ finished: () => true, depth: () => 3, towerBest: 100, tally: () => 15 });
    expect([wardens!(paid), sleepers!(paid), spire!(paid)]).toEqual([0, 0, 0]);
  });
});

describe('the calendar', () => {
  it('counts days and weeks one by one, also over new year', () => {
    days.forEach(({ index }, i) => expect(index).toBe(days[0]!.index + i));
    weeks.forEach(({ index }, i) => expect(index).toBe(weeks[0]!.index + i));
    expect(dateBefore(new Date('2027-01-05T23:59:00Z'), 14)).toBe('2026-12-22');
  });
  it('turns the week on Monday', () => {
    expect(weekOf(new Date('2026-12-27T23:59:59Z')).id).toBe('week:2026-12-21');
    expect(weekOf(new Date('2026-12-28T00:00:00Z'))).toMatchObject({ id: 'week:2026-12-28', endsAt: '2027-01-04T00:00:00.000Z' });
  });
});

describe('the board', () => {
  it('posts the same three different missions all day, one of them easy', () => {
    for (const day of days) {
      const picked = idsOf(dailiesOf(day));
      expect(new Set(picked).size).toBe(3);
      expect(picked.filter((id) => idsOf(DAILY_EASY).includes(id))).toHaveLength(1);
      expect(idsOf(dailiesOf({ ...day }))).toEqual(picked);
    }
  });
  it.each([['daily', days.map(dailiesOf)], ['weekly', weeks.map(weekliesOf)]])('never posts a %s mission twice running', (_, turns) => {
    turns.slice(1).forEach((goals, i) => expect(idsOf(goals).filter((id) => idsOf(turns[i]!).includes(id))).toEqual([]));
  });
  it('gives every mission its turn', () => {
    const times = Map.groupBy(days.flatMap(dailiesOf), ({ id }) => id);
    expect(times.size).toBe(DAILY_EASY.length + DAILY.length);
    for (const [id, turns] of times) expect(turns.length, id).toBeGreaterThan(80);
    expect(new Set(weeks.flatMap(weekliesOf)).size).toBe(WEEKLY_BIG.length + WEEKLY.length);
  });
});

describe('the economy', () => {
  // A rough price, only to compare rewards
  const WORTH: Record<Resource, number> = { draw: 5, reed: 1, shell: 2, pearl: 5, moon: 25, dust: 0.4, shard: 1, bell: 20, wick: 20, glass: 20, feather: 20, drop: 20, plum: 1, kelp: 1, nut: 1, root: 1, mint: 1, ribbon: 2, marble: 2, whistle: 2, pebble: 2, posy: 2, amber: 30, notes: 1, log: 5, memoir: 20 };
  const worth = (amounts: Amounts) => (Object.entries(amounts) as [Resource, number][]).reduce((sum, [resource, amount]) => sum + WORTH[resource] * amount, 0);
  const inWins = (...goals: Goal[]) => goals.reduce((sum, { reward }) => sum + worth(reward), 0) / worth(WIN_REWARDS.normal);
  const between = (goals: Goal[], low: number, high: number) => {
    for (const goal of goals) { expect(inWins(goal), goal.id).toBeGreaterThanOrEqual(low); expect(inWins(goal), goal.id).toBeLessThanOrEqual(high); }
  };
  it('pays a little more than two arena wins a day', () => {
    for (const day of days) expect(Math.abs(inWins(...dailiesOf(day)) - 2.35)).toBeLessThan(0.4);
  });
  it('pays about nine arena wins a week, with one Moon Charm and one Deep Amber', () => {
    for (const week of weeks) {
      const goals = weekliesOf(week);
      expect(Math.abs(inWins(...goals) - 9)).toBeLessThan(1);
      for (const once of ['moon', 'amber'] as const) expect(goals.reduce((sum, { reward }) => sum + (reward[once] ?? 0), 0)).toBe(1);
    }
  });
  it('pays side and story missions inside their range, more for later chapters', () => {
    between(SIDE, 1.25, 3);
    between(STORY, 2.6, 7.5);
    between(MISSIONS, 1.8, 5);
    const wardens = STORY.filter(({ id }) => id.endsWith('warden')).map((goal) => inWins(goal));
    expect(wardens).toEqual([...wardens].sort((a, b) => a - b));
  });
  it('raises achievement steps gently', () => {
    const steps = [...LADDERS, ...HOLLOW_GOALS];
    between(steps, 0.5, 10.5);
    for (const goal of steps) if (goal.step!.at > 1) expect(inWins(goal), goal.id).toBeGreaterThan(inWins(findGoal(goal.needs!)!));
  });
  it('keeps Moon Charms rare', () => {
    expect(MOON_CHARM_CHANCE.normal).toBe(0);
    const giving = LASTING.filter(({ reward }) => reward.moon);
    expect(giving.every(({ step }) => step && step.at === step.of)).toBe(true);
    expect(giving.reduce((sum, { reward }) => sum + reward.moon!, 0)).toBe(6);
  });
});
