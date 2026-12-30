import { describe, expect, it } from 'vitest';
import { SPECIES } from '../../src/content/species.js';
import { chooseIntent } from '../../src/engine/ai.js';
import { applyAction, createBattle } from '../../src/engine/battle.js';
import { buildEnemies, DIFFICULTY } from '../../src/engine/enemies.js';
import { pick } from '../../src/engine/rng.js';
import { activeUnit } from '../../src/engine/rules.js';
import { unitSetup } from '../../src/engine/setup.js';
import { creatureStats } from '../../src/engine/stats.js';
import { FIRST_SWELL } from '../../src/engine/vitals.js';
import { dummy } from './combat-kit.js';

const FIGHTS = 80;
function arenaFight(seed: number) {
  const rng = { rng: seed * 7919 };
  const team = Array.from({ length: 3 }, () => pick(rng, SPECIES)).map((species) => ({ ...unitSetup(species, 20, creatureStats(species, 20, 2, 'even'), 2), star: 2 }));
  let { state } = createBattle({ seed, teams: [team, buildEnemies(rng, 'normal', team)], ai: [null, DIFFICULTY.normal.grade] });
  let ultimates = 0;
  while (state.winner === null) {
    const step = applyAction(state, 0, chooseIntent(state, activeUnit(state)!, 'elite', 0).action);
    ultimates += step.events.filter((event) => event.t === 'move' && event.style === 'ultimate' && event.unit.startsWith('a')).length;
    state = step.state;
  }
  return ultimates;
}

describe('the first swell', () => {
  it('lifts both sides alike, unless a lesson says otherwise', () => {
    const teams: Parameters<typeof createBattle>[0]['teams'] = [[dummy(9)], [dummy(5)]];
    expect(createBattle({ seed: 1, teams, ai: [null, 'wild'] }).state.momentum).toEqual([FIRST_SWELL, FIRST_SWELL]);
    expect(createBattle({ seed: 1, teams, ai: [null, 'wild'], ahead: { momentum: 70 } }).state.momentum).toEqual([70, FIRST_SWELL]);
  });
  it('brings an ultimate into most arena fights', { timeout: 30_000 }, () => {
    const counts = Array.from({ length: FIGHTS }, (_, i) => arenaFight(i + 1));
    expect(counts.filter(Boolean).length / FIGHTS).toBeGreaterThan(0.75);
    // And it stays something special
    expect(counts.reduce((sum, count) => sum + count, 0) / FIGHTS).toBeLessThan(1.8);
  });
});
