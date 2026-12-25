import { describe, expect, it } from 'vitest';
import type { BattleAction, BattleEvent, WeatherId } from '@hollowtide/contracts';
import { CONDITIONS } from '../../src/content/conditions.js';
import { DUEL_ROUNDS, duelSetup } from '../../src/content/duels.js';
import { SPECIES } from '../../src/content/species.js';
import { WEATHERS } from '../../src/content/weather.js';
import { optionsFor } from '../../src/engine/ai.js';
import { applyAction, createBattle } from '../../src/engine/battle.js';
import { pick, type RngHolder } from '../../src/engine/rng.js';
import { activeUnit } from '../../src/engine/rules.js';
import type { BattleState } from '../../src/engine/types.js';
import { lastOf } from './combat-kit.js';

const KITS = [...new Set(SPECIES.map(({ kit }) => kit))];
const LONGEST = 3 * 2 * 80;
type Options = { kits: number[]; seed: number; weather?: WeatherId; roundLimit?: number };

const open = ({ kits, seed, weather, roundLimit }: Options): BattleState => {
  const team = (numbers: number[]) => numbers.map((nth) => duelSetup(lastOf(KITS[nth % KITS.length]!)));
  return createBattle({ seed, teams: [team(kits.slice(0, 3)), team(kits.slice(3))], ai: [null, null], weather, roundLimit }).state;
};
// Anything a person could press, wise or not
function anyMove(state: BattleState, dice: RngHolder): BattleAction {
  const unit = activeUnit(state)!;
  const items: BattleAction[] = unit.items.map((itemId) => ({ type: 'item', itemId }));
  return pick(dice, [...optionsFor(state, unit, 'elite').map(({ action }) => action), { type: 'defend' }, ...items]);
}

const numbersOf = (event: BattleEvent) => Object.values(event).filter((value): value is number => typeof value === 'number');
function checkSound(state: BattleState, events: BattleEvent[]) {
  for (const event of events) for (const value of numbersOf(event)) expect(value, JSON.stringify(event)).toBeGreaterThanOrEqual(0);
  for (const unit of state.units) {
    for (const value of [unit.hp, unit.barrier, unit.guard, unit.atk, unit.def, unit.spd]) expect(Number.isFinite(value) && value >= 0, `${unit.name} ${JSON.stringify(unit)}`).toBe(true);
    expect(unit.hp).toBeLessThanOrEqual(unit.maxHp);
    expect(Number.isInteger(unit.hp) && Number.isInteger(unit.barrier), unit.name).toBe(true);
    if (unit.fainted) expect([unit.hp, unit.conditions, unit.late ?? []]).toEqual([0, [], []]);
    for (const { id, turns, stock = 0, tied } of unit.conditions) {
      expect(CONDITIONS[id].lasts ? turns === 0 : turns > 0, `${unit.name} ${id} ${turns}`).toBe(true);
      expect(stock).toBeGreaterThanOrEqual(0);
      if (tied) expect(state.units.find((other) => other.id === tied)!.conditions.some((other) => other.id === id && other.tied === unit.id)).toBe(true);
    }
  }
}
function playOut(start: BattleState, dice: RngHolder, step: (state: BattleState) => BattleState = (state) => state): BattleState {
  let state = start;
  for (let i = 0; state.winner === null; i++) {
    expect(i).toBeLessThan(LONGEST * 2);
    const next = applyAction(state, activeUnit(state)!.side, anyMove(state, dice));
    checkSound(next.state, next.events);
    state = step(next.state);
  }
  return state;
}
// Every kit gets its turn in every place
const lineup = (seed: number) => [0, 1, 2, 3, 4, 5].map((place) => seed + place * 9);

describe('battles of random moves', () => {
  it('has every kit there is', () => {
    expect(KITS).toHaveLength(52);
  });
  it.each(Array.from({ length: 13 }, (_, i) => i))('always end, and no number goes below zero, part %i', (part) => {
    const skies = [undefined, ...(Object.keys(WEATHERS) as WeatherId[])];
    for (let seed = part * 12; seed < (part + 1) * 12; seed++) {
      const { winner } = playOut(open({ kits: lineup(seed), seed: seed * 71 + 5, weather: skies[seed % skies.length], ...(seed % 2 && { roundLimit: DUEL_ROUNDS }) }), { rng: seed * 7919 + 1 });
      expect([0, 1]).toContain(winner);
    }
  });
  it('read the same after every save, and never change what was saved', () => {
    for (let seed = 1; seed <= 18; seed++) {
      const start = open({ kits: lineup(seed * 3), seed, roundLimit: DUEL_ROUNDS });
      const frozen = JSON.stringify(start);
      const straight = playOut(start, { rng: seed });
      const saved = playOut(start, { rng: seed }, (state) => JSON.parse(JSON.stringify(state)) as BattleState);
      expect(saved).toEqual(JSON.parse(JSON.stringify(straight)));
      expect(JSON.stringify(start)).toBe(frozen);
    }
  });
});
