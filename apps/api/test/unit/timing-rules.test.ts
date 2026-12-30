import { describe, expect, it } from 'vitest';
import type { BattleEvent } from '@hollowtide/contracts';
import { TRAITS } from '../../src/content/traits.js';
import { DUEL_ROUNDS, duelSetup } from '../../src/content/duels.js';
import { speciesNamed } from '../../src/content/species.js';
import { createBattle } from '../../src/engine/battle.js';
import type { BattleState, Unit, UnitSetup } from '../../src/engine/types.js';
import { battleView } from '../../src/engine/view.js';
import { act, attack, average, battle, cast, condition, conditions, defend, dummy, effectOf, fighter, hitsOn, only, passRound, say, unit, until } from './combat-kit.js';

const wear = (of: Unit, ...worn: Unit['conditions']) => { of.conditions.push(...worn); };
const lostBy = (events: BattleEvent[], id: string) => hitsOn(events, id).reduce((sum, { amount }) => sum + amount, 0);
// Chance evens out over many seeds
const usual = (state: BattleState, action: Parameters<typeof act>[1], target = 'b0') =>
  average(Array.from({ length: 150 }, (_, i) => lostBy(act({ ...state, rng: i * 7919 }, action).events, target)));

describe('Never Stays Down', () => {
  const against = (foes: UnitSetup[], hp = 1, mates: UnitSetup[] = []) => {
    const state = battle([fighter('TBoy', { spd: 5 }), ...mates], foes);
    unit(state, 'a0').hp = hp;
    return state;
  };
  it('tips over instead of fainting', () => {
    const down = act(against([dummy(900), dummy(800)]), attack('a0'));
    expect(unit(down.state, 'a0')).toMatchObject({ hp: 1, fainted: false });
    expect(only(down.events, 'tip')).toEqual([{ t: 'tip', unit: 'a0', up: false, hp: 1 }]);
    expect(only(down.events, 'faint')).toEqual([]);
    expect(conditions(unit(down.state, 'a0'))).toEqual(['tipped']);
  });
  it('is back with a quarter of its HP, and may act', () => {
    const state = against([dummy(900), dummy(800)]);
    const down = act(state, attack('a0')).state;
    const { state: later, events } = act(down, defend);
    expect(only(events, 'tip')).toEqual([{ t: 'tip', unit: 'a0', up: true, hp: 1 + 4000 * 0.25 }]);
    expect(conditions(unit(later, 'a0'))).toEqual([]);
    expect(only(act(later, attack('b0')).events, 'damage')[0]).toMatchObject({ unit: 'b0', by: 'a0' });
  });
  it('is finished by any hit while it lies there, and does it only once', () => {
    const down = act(against([dummy(900), dummy(800)]), attack('a0')).state;
    const finished = act(down, attack('a0'));
    expect(only(finished.events, 'faint')).toMatchObject([{ unit: 'a0', by: 'b1' }]);
    expect(finished.state.winner).toBe(1);

    let state = act(against([dummy(900)]), attack('a0')).state;
    state = until(state, 'b0').state;
    Object.assign(unit(state, 'a0'), { hp: 1, barrier: 0 });
    expect(unit(act(state, attack('a0')).state, 'a0').fainted).toBe(true);
  });
  it('is not finished by the same area hit that tipped it over', () => {
    const { state: after, events } = act(against([fighter('Nyaminyut', { spd: 900 }), fighter('Nyaminyut', { spd: 800 })], 1, [dummy(4)]), cast('nyut', 'a0'));
    expect(hitsOn(events, 'a0')).toHaveLength(1);
    expect(hitsOn(events, 'a1')).toHaveLength(1);
    expect(unit(after, 'a0')).toMatchObject({ hp: 1, fainted: false });
    expect(unit(act(after, cast('nyut', 'a0')).state, 'a0').fainted).toBe(true);
  });
  it('tips over from poison too, and loses that turn', () => {
    const state = battle([dummy(900), fighter('TBoy', { spd: 800 })], [dummy(1)]);
    Object.assign(unit(state, 'a1'), { hp: 1, status: { kind: 'poison', turns: 4 } });
    const { state: after, events } = act(state, defend);
    expect(only(events, 'tick')).toHaveLength(1);
    expect(only(events, 'tip')).toMatchObject([{ unit: 'a1', up: false }]);
    expect(after.order[after.turn]).toBe('b0');
    // Upright first, then the tick
    const next = until(after, 'a1');
    expect(only(next.events, 'tip')).toMatchObject([{ up: true }]);
    expect(unit(next.state, 'a1').hp).toBeGreaterThan(1);
  });
  it('pays nobody for a knockout that was none', () => {
    const { events, state } = act(against([dummy(900)]), attack('a0'));
    expect(only(events, 'momentum').filter(({ side }) => side === 0)).toEqual([]);
    expect(state.winner).toBeNull();
  });
  it('keeps a duel open, and stays a secret until it happens', () => {
    // The view needs a known family
    const { state } = createBattle({ seed: 4, teams: [[duelSetup(speciesNamed('Slagbuck'))], [{ ...duelSetup(speciesNamed('Brinepup')), kit: 'tboy' }]], ai: [null, null], roundLimit: DUEL_ROUNDS });
    const mine = until(state, 'a0').state;
    Object.assign(unit(mine, 'b0'), { hp: 1, barrier: 0, anchored: false });
    const seen = () => battleView(mine, 0, { id: 'x', mode: 'duel', version: 0, rewards: null, islandId: null });
    // The forecast must not give it away
    expect(seen().forecast.find(({ action }) => action === 'attack')!.fells).toBe(true);
    unit(mine, 'b0').traitShown = true;
    expect(seen().forecast.find(({ action }) => action === 'attack')!.fells).toBe(false);
    const { state: after } = act({ ...mine, rng: 3 }, attack('b0'));
    expect(after.winner).toBeNull();
    expect(unit(after, 'b0').traitShown).toBe(true);
  });
});

describe('Storm Warning', () => {
  const called = (...others: UnitSetup[]) => {
    const start = battle([fighter('TBoy', { spd: 900 })], [dummy(1), dummy(500), ...others]);
    return act(start, cast('stormWarning', 'b0')).state;
  };
  const strikes = (events: BattleEvent[]) => only(events, 'damage').filter(({ source }) => source === 'storm');
  it('leaves the round it was called in alone, then strikes the first to act', () => {
    const { state, events } = passRound(called());
    expect(strikes(events)).toMatchObject([{ unit: 'a0', by: 'a0' }]);
    expect(conditions(unit(state, 'a0'))).toEqual([]);
  });
  it('does not care whose side it is, and strikes once', () => {
    const state = called();
    unit(state, 'b1').spd = 5000;
    const round = passRound(state);
    expect(strikes(round.events)).toMatchObject([{ unit: 'b1', by: 'a0' }]);
    expect(strikes(passRound(round.state).events)).toEqual([]);
  });
  it('waits for somebody who can act when the first cannot', () => {
    for (const stop of [(of: Unit) => { of.broken = true; }, (of: Unit) => { of.status = { kind: 'sleep', turns: 2 }; }]) {
      const state = called();
      unit(state, 'b1').spd = 5000;
      let now = state;
      while (now.round === state.round && now.order[now.turn] !== 'b0') now = act(now, defend).state;
      stop(unit(now, 'b1'));
      const { events } = act(now, defend);
      expect(only(events, 'skip')).toMatchObject([{ unit: 'b1' }]);
      expect(strikes(events)).toMatchObject([{ unit: 'a0' }]);
    }
  });
  it('blows over when the one who called it is down', () => {
    const state = until(called(), 'b0').state;
    Object.assign(unit(state, 'a0'), { hp: 1, barrier: 0 });
    unit(state, 'a0').spent.push('tipsOver');
    const { state: after } = act(state, attack('a0'));
    expect([after.winner, conditions(unit(after, 'a0'))]).toEqual([1, []]);
  });
  it('passes glass and threads', () => {
    const state = called();
    unit(state, 'b1').spd = 5000;
    wear(unit(state, 'b0'), { ...condition('glass', 0.5, 5, 'b0'), stock: 1000 });
    const { events } = passRound(state);
    expect(strikes(events)).toHaveLength(1);
    expect(only(events, 'caught')).toEqual([]);
  });
});

describe('a late move', () => {
  const lit = (skill: 'slowMatch' | 'grandFinale', foes = [dummy(1), dummy(2)]) =>
    act(battle([fighter('Fizzard', { spd: 900 })], foes), cast(skill, 'b0'));
  const boom = (events: BattleEvent[]) => only(events, 'move').filter(({ name }) => name === 'Grand Finale' || name === 'Slow Match');
  it('goes off at the start of the next turn, before its owner acts', () => {
    const now = lit('grandFinale');
    expect(only(now.events, 'damage')).toEqual([]);
    expect(conditions(unit(now.state, 'a0'))).toEqual(['lit']);
    const { state, events } = until(act(now.state, defend).state, 'a0');
    expect(boom(events)).toMatchObject([{ unit: 'a0', target: null }]);
    expect(new Set(only(events, 'damage').map(({ unit: id }) => id))).toEqual(new Set(['b0', 'b1']));
    expect([conditions(unit(state, 'a0')), unit(state, 'a0').late]).toEqual([[], []]);
  });
  it('is lost when its owner faints first', () => {
    const { state } = lit('grandFinale');
    Object.assign(unit(state, 'a0'), { hp: 1, barrier: 0, anchored: false });
    const { state: after, events } = act(until(state, 'b1').state, attack('a0'));
    expect(unit(after, 'a0')).toMatchObject({ fainted: true, late: [] });
    expect(boom(events)).toEqual([]);
  });
  it('goes off all the same when its owner sleeps', () => {
    const { state } = lit('grandFinale');
    unit(state, 'a0').status = { kind: 'sleep', turns: 2 };
    const { events } = passRound(until(state, 'b0').state);
    expect(boom(events)).toHaveLength(1);
    expect(only(events, 'skip')).toMatchObject([{ unit: 'a0', reason: 'sleep' }]);
  });
  it('finds somebody else when its target is gone', () => {
    const { state } = lit('slowMatch', [dummy(1), dummy(2), dummy(3)]);
    Object.assign(unit(state, 'b0'), { hp: 0, fainted: true });
    state.order = state.order.filter((id) => id !== 'b0');
    unit(state, 'b2').hp = 10;
    const { events } = until(state, 'a0');
    const [late] = [...boom(events), ...boom(passRound(state).events)];
    expect(late).toMatchObject({ target: 'b1' });
  });
  it('keeps the strength it was lit with', () => {
    const finale = (boost: number) => {
      const state = battle([fighter('Fizzard', { spd: 900 })], [dummy(1)]);
      unit(state, 'a0').next = boost ? { power: boost, crit: false, guard: 0, hits: 0 } : null;
      const { state: waiting } = act(state, cast('grandFinale', 'b0'));
      return waiting.units[0]!.late![0]!.boost;
    };
    expect(finale(0)).toBe(1);
    expect(finale(1)).toBeGreaterThanOrEqual(1);
  });
});

describe('Roll', () => {
  const { by, upTo } = effectOf('tumbleslate', 0, 'roll');
  const rolling = (amount: number) => {
    const state = battle([fighter('Tumbleslate', { spd: 900 })], [dummy(1)], { commands: [['press'], null] });
    if (amount) wear(unit(state, 'a0'), condition('rolling', amount, 0));
    return state;
  };
  it('is harder each turn in a row, up to a point', () => {
    let state = rolling(0);
    const speeds: number[] = [];
    for (let i = 0; i < 6; i++) {
      state = until(act(state, cast('roll')).state, 'a0').state;
      speeds.push(unit(state, 'a0').conditions.find(({ id }) => id === 'rolling')!.amount);
    }
    expect(speeds[0]).toBeCloseTo(by);
    expect(speeds[1]).toBeCloseTo(by * 2);
    expect(speeds.at(-1)).toBeCloseTo(upTo);
    expect(usual(rolling(upTo), cast('roll')) / usual(rolling(0), cast('roll'))).toBeCloseTo(1 + upTo, 0);
  });
  it('ends with any other move, but not with a command', () => {
    expect(conditions(unit(act(rolling(0.5), defend).state, 'a0'))).toEqual([]);
    expect(conditions(unit(act(rolling(0.5), attack()).state, 'a0'))).toEqual([]);
    const state = rolling(0.5);
    expect(conditions(unit(act(state, say('press')).state, 'a0'))).toEqual(['pressed', 'rolling']);
  });
  it('counts twice for Full Stop, which ends it', () => {
    const fast = usual(rolling(1), cast('fullStop')) / usual(rolling(0), cast('fullStop'));
    expect(fast).toBeGreaterThan(2.6);
    expect(fast).toBeLessThan(3.4);
    expect(conditions(unit(act(rolling(1), cast('fullStop')).state, 'a0'))).toEqual([]);
  });
  it('stops when its turn is lost', () => {
    const state = until(act(rolling(0), cast('roll')).state, 'b0').state;
    unit(state, 'a0').status = { kind: 'sleep', turns: 2 };
    expect(conditions(unit(act(state, defend).state, 'a0'))).toEqual([]);
  });
  it('keeps the Guard from being chipped', () => {
    const chip = (amount: number) => {
      const state = battle([dummy(900, { elements: ['frost'] })], [fighter('Tumbleslate', { spd: 1 })]);
      if (amount) wear(unit(state, 'b0'), condition('rolling', amount, 0));
      const before = unit(state, 'b0').guard;
      return before - unit(act(state, attack()).state, 'b0').guard;
    };
    expect([chip(0) > 0, chip(0.5)]).toEqual([true, 0]);
  });
});

describe('who acts when', () => {
  it('Play In brings the next teammate to the front, heals it and arms it', () => {
    const state = battle([fighter('Trumpetal', { spd: 900 }), dummy(1)], [dummy(500), dummy(400)]);
    unit(state, 'a1').hp = 1000;
    const { state: after } = act(state, cast('playIn', 'a0'));
    expect(after.order[after.turn]).toBe('a1');
    expect(unit(after, 'a1').hp).toBeGreaterThan(1000);
    expect(conditions(unit(after, 'a1'))).toEqual(['atkUp']);
  });
  it('Parade brings the whole team, in the order it had', () => {
    const state = battle([fighter('Trumpetal', { spd: 900 }), dummy(1), dummy(2)], [dummy(500), dummy(400)]);
    expect(act(state, cast('parade', 'a0')).state.order).toEqual(['a0', 'a2', 'a1', 'b0', 'b1']);
  });
  it('and the teammate right after a Trumpetal hits harder', () => {
    const led = (kit: string) => {
      const start = battle([fighter(kit, { spd: 900 }), dummy(800)], [dummy(1)]);
      return usual(until(act(start, defend).state, 'a1').state, attack());
    };
    expect(led('Trumpetal') / led('Medusong')).toBeCloseTo(1 + TRAITS.trumpetal.rules.leadsIn!, 1);
  });
});

describe('weather and time', () => {
  it('Open Up brings a Thunderhead, and otherwise keeps the weather that is up', () => {
    const open = (weather?: 'springTide') => act(battle([fighter('Parasquall', { spd: 900 })], [dummy(1)], { weather }), cast('openUp')).state.weather!;
    expect(open()).toMatchObject({ id: 'thunderhead' });
    const kept = open('springTide');
    const { rounds } = battle([dummy(900)], [dummy(1)], { weather: 'springTide' }).weather!;
    expect(kept).toEqual({ id: 'springTide', rounds: rounds + 2 });
  });
  it('Cloudburst splashes only in weather', () => {
    const splashed = (weather?: 'springTide') => hitsOn(act(battle([fighter('Parasquall', { spd: 900 })], [dummy(1), dummy(1)], { weather }), cast('cloudburst')).events, 'b1').length;
    expect([splashed(), splashed('springTide')]).toEqual([0, 1]);
  });
  it('a Fizzard hits harder with every round', () => {
    const late = (round: number) => usual({ ...battle([fighter('Fizzard', { spd: 900 })], [dummy(1)]), round }, attack());
    expect(late(4)).toBeGreaterThan(late(1) * 1.1);
  });
});
