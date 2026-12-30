import { describe, expect, it } from 'vitest';
import type { BattleEvent } from '@hollowtide/contracts';
import { SPECIES, speciesNamed } from '../../src/content/species.js';
import { applyAction, createBattle, ROUND_LIMIT } from '../../src/engine/battle.js';
import { expectedDamage } from '../../src/engine/damage.js';
import { activeUnit, alive } from '../../src/engine/rules.js';
import { unitSetup } from '../../src/engine/setup.js';
import { creatureStats, expToNext, gainExp, levelCap } from '../../src/engine/stats.js';
import { IllegalAction, type BattleState, type Grade, type UnitSetup } from '../../src/engine/types.js';

const setup = (name: string, over: Partial<UnitSetup> = {}): UnitSetup => {
  const s = speciesNamed(name);
  return { ...unitSetup(s, 20, creatureStats(s, 20, 1, 'even')), ...over };
};
const fast = { hp: 400, atk: 100, def: 100, spd: 999 };
const slow = { hp: 400, atk: 100, def: 100, spd: 1 };
const duel = (mine: Partial<UnitSetup>, theirs: Partial<UnitSetup>, ai: Grade | null = null, seed = 7) =>
  createBattle({ seed, teams: [[setup('Slagbuck', { stats: fast, ...mine })], [setup('Kitelet', { stats: slow, ...theirs })]], ai: [null, ai] });
const unit = (state: BattleState, id: string) => state.units.find((u) => u.id === id)!;
const has = (events: BattleEvent[], t: BattleEvent['t']) => events.some((event) => event.t === t);

describe('growth', () => {
  it('raises every stat of every species at every level', () => {
    for (const species of SPECIES) for (const level of [1, 2, 17, 60, 149]) {
      const now = creatureStats(species, level, 1, 'stern');
      const next = creatureStats(species, level + 1, 1, 'stern');
      for (const key of ['hp', 'atk', 'def', 'spd'] as const) expect(next[key]).toBeGreaterThan(now[key]);
    }
  });
  it('carries exp over levels and stops at the star cap', () => {
    expect(gainExp(1, 0, 1, expToNext(1) + expToNext(2) + 5)).toEqual({ level: 3, exp: 5 });
    expect(gainExp(29, 0, 1, 1e6)).toEqual({ level: levelCap(1), exp: 0 });
  });
});

describe('battle rules', () => {
  it('replays identically from the same seed', () => {
    const run = () => {
      let { state } = createBattle({ seed: 42, teams: [[setup('Slagbuck'), setup('Brinehelm'), setup('Filabee')], [setup('Kitelet'), setup('Cairnox'), setup('Medusong')]], ai: [null, 'elite'] });
      while (state.winner === null) state = applyAction(state, 0, { type: 'attack', target: (alive(state, 1).find((u) => u.taunting) ?? alive(state, 1)[0]!).id }).state;
      return state;
    };
    expect(run()).toEqual(run());
  });
  it('orders turns by speed', () => {
    expect(duel({ stats: slow }, { stats: fast }).state.order).toEqual(['b0', 'a0']);
  });
  it('chips guard on weakness, breaks at zero, then costs a turn', () => {
    let { state } = duel({ stats: { ...fast, atk: 20 } }, { elements: ['frost'], stats: { ...slow, hp: 5000 } });
    const log: BattleEvent[] = [];
    for (let i = 0; i < 3; i++) {
      const mine = applyAction(state, 0, { type: 'attack', target: 'b0' });
      state = mine.state; log.push(...mine.events);
      if (activeUnit(state)?.id !== 'b0') continue;
      const theirs = applyAction(state, 1, { type: 'attack', target: 'a0' });
      state = theirs.state; log.push(...theirs.events);
    }
    expect(has(log, 'break')).toBe(true);
    expect(log).toContainEqual({ t: 'skip', unit: 'b0', reason: 'broken' });
    expect(unit(state, 'b0').guard).toBe(3);
  });
  it('applies a stored hit once, at double damage', () => {
    const { state } = duel({}, {});
    const [me, foe] = [unit(state, 'a0'), unit(state, 'b0')];
    const plain = expectedDamage(state, me, foe, { power: 1, element: 'ember' });
    expect(expectedDamage(state, { ...me, next: { power: 1, crit: false, guard: 0, hits: 0 } }, foe, { power: 1, element: 'ember' })).toBeCloseTo(plain * 2);
    me.next = { power: 1, crit: false, guard: 0, hits: 0 };
    expect(unit(applyAction(state, 0, { type: 'defend' }).state, 'a0').next).not.toBeNull();
    expect(unit(applyAction(state, 0, { type: 'attack', target: 'b0' }).state, 'a0').next).toBeNull();
  });
  it('keeps the turn after a command, and gives one extra action just once', () => {
    let { state } = createBattle({ seed: 7, teams: [[setup('Slagbuck', { stats: fast })], [setup('Kitelet', { stats: slow })]], ai: [null, null], commands: [['press'], null] });
    state = applyAction(state, 0, { type: 'command', commandId: 'press' }).state;
    expect(activeUnit(state)!.id).toBe('a0');
    unit(state, 'a0').extraTurn = true;
    state = applyAction(state, 0, { type: 'attack', target: 'b0' }).state;
    expect(activeUnit(state)!.id).toBe('a0');
    state = applyAction(state, 0, { type: 'attack', target: 'b0' }).state;
    expect(activeUnit(state)!.id).toBe('b0');
    expect(() => applyAction(duel({}, {}).state, 0, { type: 'command', commandId: 'press' })).toThrow(IllegalAction);
  });
  it('forces attacks into a taunting unit', () => {
    const { state } = createBattle({ seed: 3, teams: [[setup('Slagbuck', { stats: slow })], [setup('Cairnox', { stats: fast }), setup('Kitelet', { stats: { ...fast, spd: 500 } })]], ai: [null, null] });
    let next = applyAction(state, 1, { type: 'skill', skillId: 'stoneStare', target: 'b0' }).state;
    next = applyAction(next, 1, { type: 'defend' }).state;
    expect(() => applyAction(next, 0, { type: 'attack', target: 'b1' })).toThrow(/taunting/);
    expect(() => applyAction(next, 0, { type: 'attack', target: 'b0' })).not.toThrow();
  });
  it('lets Nobody Sinks Today survive a lethal hit', () => {
    let { state } = createBattle({ seed: 7, teams: [[setup('Buoyant', { stats: fast }), setup('Slagbuck', { stats: { ...slow, hp: 10 } })], [setup('Kitelet', { stats: { ...slow, spd: 9, atk: 9999 } })]], ai: [null, null] });
    state.momentum[0] = 100;
    for (const each of state.units) each.anchored = false;
    state = applyAction(state, 0, { type: 'ultimate', target: 'b0' }).state;
    expect(unit(applyAction(state, 1, { type: 'attack', target: 'a1' }).state, 'a1').hp).toBe(1);
  });
  it('requires full momentum for an ultimate and empties it', () => {
    const { state } = duel({}, {});
    expect(() => applyAction(state, 0, { type: 'ultimate', target: 'b0' })).toThrow(/Momentum/);
    state.momentum[0] = 100;
    expect(applyAction(state, 0, { type: 'ultimate', target: 'b0' }).state.momentum[0]).toBeLessThan(100);
  });
  it.each([
    ['dead target', { type: 'attack', target: 'b2' }], ['own side', { type: 'attack', target: 'a0' }],
    ['unknown skill', { type: 'skill', skillId: 'dreamSnare', target: 'b0' }],
  ] as const)('rejects %s without changing state', (_name, action) => {
    const { state } = duel({}, {});
    const before = structuredClone(state);
    expect(() => applyAction(state, 0, action)).toThrow(IllegalAction);
    expect(state).toEqual(before);
  });
  it('rejects acting for the other side or after the end', () => {
    const { state } = duel({}, {});
    expect(() => applyAction(state, 1, { type: 'defend' })).toThrow(/not your turn/);
    expect(() => applyAction({ ...state, winner: 0 }, 0, { type: 'defend' })).toThrow(/over/);
  });
  it('puts skills on cooldown and shows intents only for AI units', () => {
    const { state } = duel({}, {}, 'elite');
    expect(unit(state, 'b0').intent).not.toBeNull();
    expect(unit(state, 'a0').intent).toBeNull();
    const next = applyAction(state, 0, { type: 'skill', skillId: 'kindlebrand', target: 'b0' }).state;
    if (next.winner === null) expect(() => applyAction(next, 0, { type: 'skill', skillId: 'kindlebrand', target: 'b0' })).toThrow(/not ready/);
  });
  it('always ends, even when both sides only defend', () => {
    let { state } = duel({}, {});
    while (state.winner === null) state = applyAction(state, activeUnit(state)!.side, { type: 'defend' }).state;
    expect(state.round).toBe(ROUND_LIMIT);
    expect(state.winner).toBe(0);
  });
  it('announces each faint exactly once', () => {
    let { state } = createBattle({ seed: 9, teams: [[setup('Slagbuck'), setup('Brinehelm')], [setup('Kitelet'), setup('Filabee')]], ai: [null, 'trainer'] });
    const faints: string[] = [];
    while (state.winner === null) {
      const step = applyAction(state, 0, { type: 'attack', target: (alive(state, 1).find((u) => u.taunting) ?? alive(state, 1)[0]!).id });
      state = step.state;
      faints.push(...step.events.flatMap((event) => (event.t === 'faint' ? [event.unit] : [])));
    }
    expect(new Set(faints).size).toBe(faints.length);
    expect(faints.length).toBe(state.units.filter((u) => u.hp <= 0).length);
  });
});
