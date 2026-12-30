import { describe, expect, it } from 'vitest';
import { hurts } from '../../src/content/elements.js';
import { ISLANDS } from '../../src/content/islands.js';
import { strikesOf } from '../../src/content/skills.js';
import { getSpecies, WILD_SPECIES } from '../../src/content/species.js';
import { giftsOf } from '../../src/content/talents.js';
import { applyAction, createBattle } from '../../src/engine/battle.js';
import { buildFight, poolFor } from '../../src/engine/enemies.js';
import type { UnitSetup } from '../../src/engine/types.js';
import { sensible } from '../../scripts/policies.js';
import { crewOf, newcomer } from './first-crew.js';

const fightAt = (id: string) => ISLANDS[0]!.nodes.find((node) => node.id === id)!.fight!;
const STARTERS = WILD_SPECIES.filter(({ tier, evolvesFrom, evolvesTo }) => tier === 2 && evolvesFrom === null && evolvesTo.length > 0).map(({ name }) => name);
const SEEDS = Array.from({ length: 20 }, (_, i) => (i + 1) * 104_729);

function play(team: UnitSetup[], foes: UnitSetup[], seed: number) {
  let { state } = createBattle({ seed, teams: [team, foes], ai: [null, 'wild'] });
  while (state.winner === null) state = applyAction(state, 0, sensible(state)).state;
  return state;
}

describe('the first fight', () => {
  it.each(STARTERS)('has something to find out for %s, and is over in a few rounds', (name) => {
    const team = [newcomer(name)];
    const ends = SEEDS.map((rng) => {
      const [foe] = buildFight({ rng }, fightAt('landing'), team);
      const species = getSpecies(foe!.speciesId);
      expect(strikesOf(team[0]!).some((element) => hurts(element, species.elements)), species.name).toBe(true);
      expect(giftsOf(species).talents).not.toContain('heals');
      expect(species.evolvesFrom).toBeNull();
      return play(team, [foe!], rng);
    });
    expect(ends.filter(({ winner }) => winner === 0).length).toBeGreaterThanOrEqual(19);
    expect(ends.reduce((sum, { round }) => sum + round, 0) / ends.length).toBeLessThan(6);
  });
  it('gives every one of the team somebody of its own', () => {
    const team = crewOf(3);
    for (const rng of SEEDS) {
      const foes = buildFight({ rng }, fightAt('tidepools'), team);
      expect(new Set(foes.map(({ speciesId }) => speciesId)).size).toBe(3);
      expect(foes.filter((foe, i) => strikesOf(team[i]!).some((element) => hurts(element, foe.elements))).length).toBeGreaterThanOrEqual(2);
    }
  });
  it('waits with the creatures of the shore once the team has grown', () => {
    const grown = crewOf(2).map((setup) => ({ ...setup, level: 12 }));
    const { foes } = fightAt('landing');
    const pools = foes.map((slot) => ('species' in slot ? [] : poolFor(slot).map(({ id }) => id)));
    for (const rng of SEEDS) for (const [i, foe] of buildFight({ rng }, fightAt('landing'), grown).entries()) expect(pools[i]).toContain(foe.speciesId);
  });
});
