import { describe, expect, it } from 'vitest';
import { KITS } from '../../src/content/kits.js';
import type { KitId } from '../../src/content/roster.js';
import { ELEMENT_SKILLS, MAX_SKILL_RANK, RANK_BONUS, skillsFor } from '../../src/content/skills.js';
import type { Species } from '../../src/content/species.js';
import type { BattleState, Unit, UnitSetup } from '../../src/engine/types.js';
import { act, attack, battle, cast, condition, defend, dummy, fighter, firstOf, hitsOn, lastOf, only, unit, until } from './combat-kit.js';

const FULL_BOOST = 1 + (MAX_SKILL_RANK - 1) * RANK_BONUS;
const ROOMY = { hp: 90_000, atk: 300, def: 250 };
const strong = (spd: number): Partial<UnitSetup> => ({ stats: { ...ROOMY, spd } });

// Everything an ability may ask for is there, and nobody can fall
function field(species: Species, skillId: string, rank: number, seed: number): BattleState {
  const team = [fighter(species, { ...strong(900), skillRanks: { [skillId]: rank } }), dummy(0, strong(500)), dummy(0, strong(400))];
  const state = battle(team, [dummy(0, strong(3)), dummy(0, strong(2)), dummy(0, strong(1))], { seed: seed * 97 });
  for (const each of state.units) Object.assign(each, { hp: 40_000, wounds: [[101, 20_000]] });
  unit(state, 'a1').conditions = [condition('defDown', 0.3)];
  unit(state, 'b0').status = { kind: 'poison', turns: 3 };
  unit(state, 'b1').status = { kind: 'burn', turns: 3 };
  state.momentum = [20, 60];
  // Even whoever starts late is up here
  state.order = ['a0', ...state.order.filter((id) => id !== 'a0')];
  return state;
}
const total = <T>(items: T[], value: (item: T) => number) => items.reduce((sum, item) => sum + value(item), 0);
const spells = ({ units }: BattleState) => total(units.flatMap(({ conditions }) => conditions), ({ amount }) => amount);
const screens = ({ units }: BattleState) => total(units.flatMap(({ conditions }) => conditions), ({ stock = 0 }) => stock);
// What a late move will do, read from what it waits with
const waiting = ({ units }: BattleState) => total(units.flatMap(({ late = [] }) => late), ({ boost }) => boost);
const stored = ({ units }: BattleState) => total(units, ({ next }: Unit) => 1 + (next?.power ?? 0));

// Sizes of what one cast does, by kind
function yields(species: Species, slot: 0 | 1 | 2, rank: number): number[] {
  const skill = skillsFor(species)[slot];
  const sizes = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let seed = 1; seed <= 12; seed++) {
    const before = field(species, skill.id, rank, seed);
    const { state, events } = act(before, { type: 'skill', skillId: skill.id, target: skill.target === 'enemy' ? 'b0' : skill.target === 'ally' ? 'a1' : 'a0' });
    const healed = only(events, 'heal').filter(({ by }) => by === 'a0');
    [
      total(only(events, 'damage').filter(({ by, source }) => by === 'a0' && source === 'hit'), ({ amount }) => amount), total(healed, ({ amount }) => amount), total(only(events, 'barrier'), ({ amount }) => amount),
      spells(state) - spells(before), stored(state) - stored(before), state.momentum[0] - state.momentum[1], screens(state), waiting(state),
    ].forEach((size, i) => { sizes[i]! += size; });
  }
  return sizes;
}

describe('a rank', () => {
  const kits = Object.keys(KITS) as KitId[];
  const cases = kits.flatMap((kit) => [...new Set([firstOf(kit), lastOf(kit)])].flatMap((species) => ([0, 2] as const).map((slot) => [species.name, skillsFor(species)[slot].name, species, slot] as const)));
  const elements = Object.values(ELEMENT_SKILLS).map(({ id, name }) => {
    const species = kits.map(lastOf).find((each) => skillsFor(each)[1].id === id)!;
    return [species.name, name, species, 1] as const;
  });
  it.each([...cases, ...elements])('of %s makes %s do more', (_, __, species, slot) => {
    const [plain, mastered] = [yields(species, slot, 1), yields(species, slot, MAX_SKILL_RANK)];
    const gains = plain.map((size, i) => (size > 0 ? mastered[i]! / size : mastered[i]! > 0.01 ? Infinity : 0));
    expect(Math.max(...gains)).toBeGreaterThan(1 + (FULL_BOOST - 1) / 2);
  });
  it('makes the critical hit of Snowblind harder', () => {
    const crit = (rank: number) => {
      const start = battle([fighter('Stoatiletto', { spd: 900, skillRanks: { snowblind: rank } })], [dummy()]);
      const ready = until(act(act(start, cast('snowblind', 'a0')).state, defend).state, 'a0').state;
      return hitsOn(act(ready, attack()).events, 'b0')[0]!;
    };
    const [plain, mastered] = [crit(1), crit(MAX_SKILL_RANK)];
    expect([plain.crit, mastered.crit]).toEqual([true, true]);
    expect(mastered.amount / plain.amount).toBeCloseTo(FULL_BOOST, 1);
  });
});
