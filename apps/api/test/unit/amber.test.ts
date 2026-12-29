import { describe, expect, it } from 'vitest';
import { EVOLUTIONS } from '../../src/content/evolutions.js';
import { LASTING } from '../../src/content/goals.js';
import { DEBT_GOALS } from '../../src/content/goals/debts.js';
import { ISLANDS } from '../../src/content/islands.js';
import { MILL_LEVELS } from '../../src/content/mill.js';
import { SLEEPERS } from '../../src/content/sleepers.js';
import { BOSS_EVERY, firstClear, foundFirst, foundWeekly, seasonClear, type FloorKind } from '../../src/content/tower.js';
import { RESTLESS_REWARD } from '../../src/modules/deep/progress.js';

const sum = (values: (number | undefined)[]) => values.reduce<number>((total, value) => total + (value ?? 0), 0);
const NEEDED = sum(EVOLUTIONS.flatMap(({ needs }) => needs.map(({ kind, target }) => (kind === 'amber' ? target : 0))));
const TOP_FLOOR = 100;
const once = {
  wardens: sum(ISLANDS.flatMap(({ nodes }) => nodes.map(({ first }) => first?.amber))),
  depths: sum(SLEEPERS.flatMap(({ depths }) => Object.values(depths).map(({ reward }) => reward.amber))),
  spire: (TOP_FLOOR / BOSS_EVERY) * foundFirst('boss').amber!,
  goals: sum(LASTING.filter((goal) => !DEBT_GOALS.includes(goal)).map(({ reward }) => reward.amber)),
};

describe('Deep Amber', () => {
  it('lies with every Warden, at every depth and on every landing of a boss, once', () => {
    expect(once).toEqual({ wardens: ISLANDS.length, depths: 3 * SLEEPERS.length, spire: 10, goals: 3 });
    for (const { depths } of SLEEPERS) for (const { again } of Object.values(depths)) expect(again).not.toHaveProperty('amber');
    for (const { nodes } of ISLANDS) for (const { repeat } of nodes) expect(repeat ?? {}).not.toHaveProperty('amber');
    for (const kind of ['normal', 'elite', 'boss'] as FloorKind[]) expect({ ...firstClear(10, kind), ...seasonClear(kind), ...foundWeekly(kind) }).not.toHaveProperty('amber');
  });
  it('is enough for nearly every great change, and the weeks bring the rest', () => {
    const all = NEEDED + MILL_LEVELS.at(-1)!.cost.amber!;
    const found = sum(Object.values(once));
    expect(found).toBeGreaterThanOrEqual(all * 0.9);
    expect(found).toBeLessThanOrEqual(all);
    expect(RESTLESS_REWARD.amber).toBe(1);
  });
});
