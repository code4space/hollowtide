import { describe, expect, it } from 'vitest';
import { DUEL_ROUNDS } from '../../src/content/duels.js';
import { createBattle } from '../../src/engine/battle.js';
import { activeUnit } from '../../src/engine/rules.js';
import { act, attack, battle, cast, defend, dummy, fighter, only, passRound, unit, until } from './combat-kit.js';

describe('hurry', () => {
  const team = () => battle([fighter('Kettlewren', { spd: 900 }), dummy(1), dummy(5)], [dummy(500), dummy(400)]);
  it('lets a teammate that has not acted go next', () => {
    const { state, events } = act(team(), cast('whistle', 'a1'));
    expect(state.order).toEqual(['a0', 'a1', 'b0', 'b1', 'a2']);
    expect(only(events, 'order')).toEqual([{ t: 'order', unit: 'a1', change: 'hurried', order: state.order }]);
    expect(activeUnit(state)!.id).toBe('a1');
    expect(passRound(state).state.order).toEqual(['a0', 'b0', 'b1', 'a2', 'a1']);
  });
  it('puts one that has acted first in the next round, once', () => {
    let state = battle([fighter('Kettlewren', { spd: 300 }), dummy(900)], [dummy(500)]);
    state = act(until(state, 'a0').state, cast('whistle', 'a1')).state;
    expect(state.order).toEqual(['a1', 'b0', 'a0']);
    const slow = battle([fighter('Hopfuse', { spd: 5 })], [dummy(500)]);
    const dashed = act(until(slow, 'a0').state, cast('boltDash')).state;
    expect([dashed.round, dashed.order]).toEqual([2, ['a0', 'b0']]);
    expect(passRound(dashed).state.order).toEqual(['b0', 'a0']);
  });
});

describe('delay', () => {
  const pull = (foe: string | null, spd = 500, boss?: 'forgeCycle') =>
    act(battle([fighter('Strandelope', { spd: 900 }), dummy(100), dummy(50)], [foe ? fighter(foe, { spd }) : dummy(spd), dummy(400)], { boss }), cast('undertow'));
  it('moves the target to the end of the round', () => {
    const { state, events } = pull(null);
    expect(state.order).toEqual(['a0', 'b1', 'a1', 'a2', 'b0']);
    expect(only(events, 'order')).toMatchObject([{ unit: 'b0', change: 'delayed' }]);
  });
  it('comes last next round when the target has acted', () => {
    let state = battle([fighter('Strandelope', { spd: 300 }), dummy(1)], [dummy(500)]);
    state = passRound(act(until(state, 'a0').state, cast('undertow')).state).state;
    expect(state.order).toEqual(['a0', 'a1', 'b0']);
  });
  it('works once a round, and once in two rounds on a Warden', () => {
    const twice = (boss?: 'forgeCycle') => {
      let state = battle([fighter('Strandelope', { spd: 900 }), fighter('Strandelope', { spd: 800 })], [dummy(500)], { boss });
      const moved: number[] = [];
      for (let round = 0; round < 4; round++) for (const id of ['a0', 'a1']) {
        state = until(state, id).state;
        unit(state, 'b0').guard = 3;
        unit(state, id).skills.forEach((slot) => { slot.cooldown = 0; });
        const step = act(state, cast('undertow'));
        if (only(step.events, 'order').length) moved.push(state.round);
        state = step.state;
      }
      return moved;
    };
    expect(twice()).toEqual([1, 2, 3, 4]);
    expect(twice('forgeCycle')).toEqual([1, 3]);
  });
  it('cannot move the wall', () => {
    const { state, events } = pull('Dolmenace');
    expect(state.order[1]).toBe('b0');
    expect(only(events, 'trait')).toContainEqual({ t: 'trait', unit: 'b0', name: 'Unmoved' });
  });
});

const tied = () => createBattle({ seed: 4, teams: [[dummy(50), dummy(50)], [dummy(50), dummy(50)]], ai: [null, null], roundLimit: DUEL_ROUNDS }).state;
describe('speed ties between people', () => {
  it('go to one side, then to the other', () => {
    let state = tied();
    const first = [];
    for (let i = 0; i < 4; i++) { first.push(state.order.map((id) => id[0]).join('')); state = passRound(state).state; }
    expect(first).toEqual(['aabb', 'bbaa', 'aabb', 'bbaa']);
  });
  it('still alternate when hurry and delay move units about', () => {
    const team = () => [fighter('Kettlewren', { spd: 50 }), fighter('Strandelope', { spd: 50 }), dummy(50)];
    let { state } = createBattle({ seed: 4, teams: [team(), team()], ai: [null, null], roundLimit: DUEL_ROUNDS });
    expect(state.order).toEqual(['a0', 'a1', 'a2', 'b0', 'b1', 'b2']);
    state = act(state, cast('whistle', 'a0')).state;
    state = act(until(state, 'a1').state, cast('undertow', 'b0')).state;
    expect(state.order.at(-1)).toBe('b0');
    // Hurried goes first, then the tie favours the other side
    expect(passRound(state).state.order).toEqual(['a0', 'b0', 'b1', 'b2', 'a1', 'a2']);
  });
});

describe('the end of a battle', () => {
  it('goes to the side whose last unit fell last when both fall between people', () => {
    const final = (ai: 'elite' | null) => {
      const { state } = createBattle({ seed: 3, teams: [[dummy(900, { stats: { hp: 4000, atk: 900, def: 100, spd: 900 } })], [fighter('Shortfuse')]], ai: [null, ai], roundLimit: DUEL_ROUNDS });
      for (const id of ['a0', 'b0']) Object.assign(unit(state, id), { hp: 1, anchored: false });
      return act(state, attack()).state;
    };
    expect(final(null)).toMatchObject({ winner: 0 });
    expect(final('elite')).toMatchObject({ winner: 0 });
    expect(final(null).units.every(({ hp }) => hp === 0)).toBe(true);
  });
  it('stops at the round limit of a duel', () => {
    let state = tied();
    while (state.winner === null) state = act(state, defend).state;
    expect(state.round).toBe(DUEL_ROUNDS);
  });
});
