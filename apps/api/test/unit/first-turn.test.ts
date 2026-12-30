import { describe, expect, it } from 'vitest';
import { duelSetup } from '../../src/content/duels.js';
import { SPECIES } from '../../src/content/species.js';
import { chooseIntent, optionsFor } from '../../src/engine/ai.js';
import { applyAction, createBattle } from '../../src/engine/battle.js';
import { forecastFor } from '../../src/engine/forecast.js';
import { pick } from '../../src/engine/rng.js';
import { activeUnit } from '../../src/engine/rules.js';
import { battleView } from '../../src/engine/view.js';
import { act, attack, battle, begin, defend, dummy, fighter, only, unit, unleash, until } from './combat-kit.js';

const killer = (spd: number) => dummy(spd, { stats: { hp: 4000, atk: 90_000, def: 100, spd } });

describe('before its first turn', () => {
  it('nobody falls, and everybody can see that', () => {
    const { state, opening } = begin([killer(900)], [dummy(5), dummy(3)], { fresh: true });
    const card = { id: 'x', mode: 'normal' as const, version: 0, rewards: null, islandId: null };
    expect(battleView(opening, 0, card).units.map(({ effects }) => effects.anchored)).toEqual([true, true, true]);
    expect(battleView(state, 0, card).units.map(({ effects }) => effects.anchored)).toEqual([false, true, true]);
    expect(forecastFor(state, unit(state, 'a0')).some(({ fells }) => fells)).toBe(false);
    expect(forecastFor(state, unit(state, 'a0')).some(({ holds }) => holds)).toBe(true);
    const { state: after, events } = act(state, attack());
    expect(unit(after, 'b0')).toMatchObject({ hp: 1, fainted: false });
    expect(only(events, 'effect')).toContainEqual({ t: 'effect', unit: 'b0', name: 'endured' });
  });
  it('lasts through the burn or poison that opens the turn, and no longer', () => {
    const { state } = begin([dummy(900)], [dummy(5), dummy(3)], { fresh: true });
    Object.assign(unit(state, 'b0'), { hp: 1, status: { kind: 'poison', turns: 3 } });
    const up = until(state, 'b0');
    expect(unit(up.state, 'b0')).toMatchObject({ hp: 1, anchored: false });
    expect(only(up.events, 'effect')).toContainEqual({ t: 'effect', unit: 'b0', name: 'endured' });
    const second = until(act(up.state, defend).state, 'a0').state;
    expect(only(act(second, defend).events, 'faint')).toMatchObject([{ unit: 'b0' }]);
  });
  it.each([['asleep', { status: { kind: 'sleep', turns: 3 }, sleepWard: 4 }], ['Broken', { broken: true, guard: 0 }]])('ends with the turn that is lost when %s', (_, over) => {
    const { state } = begin([killer(900)], [dummy(5), dummy(3)], { fresh: true });
    Object.assign(unit(state, 'b0'), over);
    const lost = act(state, defend);
    expect(only(lost.events, 'skip')).toMatchObject([{ unit: 'b0' }]);
    expect(unit(lost.state, 'b0').anchored).toBe(false);
    expect(only(act(until(lost.state, 'a0').state, attack()).events, 'faint')).toMatchObject([{ unit: 'b0' }]);
  });
  it('protects nobody whose anchor is gone', () => {
    const { state } = begin([killer(900)], [dummy(5), dummy(3)], { fresh: true });
    const old = { ...state, units: state.units.map((each) => ({ ...each, anchored: false })) };
    expect(only(act(old, attack()).events, 'faint')).toMatchObject([{ unit: 'b0' }]);
  });
  it('the AI spends no finishing blow on whoever holds on', () => {
    const state = battle([dummy(900), dummy(800)], [dummy(5), dummy(3)], { ai: 'elite' });
    for (const id of ['a0', 'a1']) unit(state, id).hp = 20;
    unit(state, 'b0').atk = 900;
    const worth = (target: string) => optionsFor(state, unit(state, 'b0'), 'elite').find(({ action }) => action.type === 'attack' && action.target === target)!.score;
    expect(worth('a0')).toBeCloseTo(worth('a1'));
    unit(state, 'a0').anchored = true;
    expect(worth('a0')).toBeLessThan(worth('a1'));
  });
  it('holds in whole duels: whoever falls has had a turn', { timeout: 20_000 }, () => {
    for (let seed = 1; seed <= 60; seed++) {
      const rng = { rng: seed * 7919 };
      const team = () => Array.from({ length: 3 }, () => duelSetup(pick(rng, SPECIES)));
      let { state, events } = createBattle({ seed, teams: [team(), team()], ai: [null, null] });
      const begun = new Set<string>();
      for (;;) {
        for (const event of events) {
          if (event.t === 'turn') begun.add(event.unit);
          if (event.t === 'faint') expect(begun).toContain(event.unit);
        }
        if (state.winner !== null) break;
        const user = activeUnit(state)!;
        ({ state, events } = applyAction(state, user.side, chooseIntent(state, user, 'elite', 0).action));
      }
    }
  });
  it('Nobody Sinks Today still works on that very turn', () => {
    const { state } = begin([fighter('Buoyant', { spd: 900 }), dummy(950)], [killer(5)], { fresh: true });
    const mine = act(state, defend).state;
    expect(mine.units.map(({ anchored }) => anchored)).toEqual([false, false, true]);
    mine.momentum[0] = 100;
    const held = act(mine, unleash()).state;
    for (const id of ['a0', 'a1']) expect(unit(act(held, attack(id)).state, id)).toMatchObject({ hp: 1, fainted: false });
  });
});
