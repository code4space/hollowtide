import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { BattleAction, WeatherId } from '@hollowtide/contracts';
import { ROSTER } from '../../src/content/roster.js';
import { activeUnit } from '../../src/engine/rules.js';
import type { BattleState, Intent } from '../../src/engine/types.js';
import { battleView } from '../../src/engine/view.js';
import { checkSound } from './ability-kit.js';
import { act, attack, battle, defend, dummy, fighter, only, passRound, say, unit, unleash } from './combat-kit.js';

const row = { id: 'x', mode: 'normal', version: 3, rewards: null, islandId: null } as const;
const COMMON = { fogged: false, brew: null, items: ['balm', 'fog'] };
// As a battle was written down before captains and summons
function aged(state: BattleState, planned?: object): BattleState {
  const { captains, summons, ...old } = structuredClone(state);
  const units = old.units.map(({ lastSkill, chain, ...rest }) => ({ ...rest, ...COMMON, intent: planned && rest.side === 1 ? { action: planned, danger: 'low' } as unknown as Intent : rest.intent }));
  return JSON.parse(JSON.stringify({ ...old, units })) as BattleState;
}
const team = (from: number, spd: number) => [0, 1, 2].map((i) => fighter(ROSTER[(from + i * 11) % ROSTER.length]!, { spd: spd - i, stats: { hp: 900, atk: 260, def: 120, spd: spd - i } }));

function finish(start: BattleState): BattleState {
  let state = start;
  for (let turn = 0; turn < 400 && state.winner === null; turn++) {
    const { forecast, units } = battleView(state, 0, row);
    const me = activeUnit(state)!;
    const open = forecast.filter(({ action }) => action === 'attack');
    const foe = open[turn % Math.max(1, open.length)]?.target ?? units.find(({ side, hp }) => side === 1 && hp > 0)!.id;
    const moves: BattleAction[] = [...(state.momentum[0] >= 100 ? [unleash(foe), unleash(me.id)] : []), attack(foe), defend];
    for (const move of moves) {
      try {
        const step = act(state, move);
        checkSound(step.state, step.events);
        state = step.state;
        break;
      } catch (error) {
        if (move === defend) throw error;
      }
    }
  }
  return state;
}

// Written by the engine of that time, items and brew included
const SAVED = JSON.parse(readFileSync(new URL('../fixtures/old-battles.json', import.meta.url), 'utf8')) as { name: string; state: BattleState }[];

describe('a battle that was really saved then', () => {
  it.each(SAVED)('loads and can be finished: $name', ({ state }) => {
    expect(state).not.toHaveProperty('captains');
    expect(state).not.toHaveProperty('summons');
    expect(state.units[0]).toHaveProperty('items');
    expect(battleView(state, 0, row)).toMatchObject({ captain: null, summons: [], round: state.round });
    expect([0, 1]).toContain(finish(state).winner);
  });
});

describe('a battle from before the overhaul', () => {
  it('can be looked at, and shows no captain and no summons', () => {
    const view = battleView(aged(battle(team(0, 300), team(5, 200), { ai: 'trainer' })), 0, row);
    expect(view).toMatchObject({ captain: null, summons: [] });
    expect(view.units).toHaveLength(6);
    for (const each of view.units) expect(each).not.toHaveProperty('items');
    expect(view.forecast.length).toBeGreaterThan(0);
  });
  it.each(Array.from({ length: 12 }, (_, i) => i))('can be played to its end (%i)', (i) => {
    const weather: WeatherId | undefined = i % 2 ? 'thunderhead' : undefined;
    let state = battle(team(i * 7, 300), team(i * 7 + 3, 250), { ai: 'elite', seed: i + 1, weather });
    for (let round = 0; round < 2 && state.winner === null; round++) state = passRound(state).state;
    const { winner } = finish(aged(state));
    expect([0, 1]).toContain(winner);
  });
  it('has a foe that planned an item do something else', () => {
    const state = aged(battle([dummy(900)], [dummy(2), dummy(1)], { ai: 'trainer' }), { type: 'item', itemId: 'balm' });
    expect(battleView(state, 0, row).units.find(({ side }) => side === 1)!.intent).toMatchObject({ targetId: null, unsure: true });
    const { events, state: after } = act(state, defend);
    expect(only(events, 'move').filter(({ unit: id }) => id.startsWith('b')).length).toBeGreaterThan(0);
    expect(after.round).toBe(2);
    for (const { intent } of after.units) expect(intent?.action.type).not.toBe('item');
  });
  it('knows no commands and gathers no Resolve', () => {
    const state = aged(battle([dummy(900)], [dummy(1)]));
    expect(() => act(state, say('press'))).toThrow('You do not have that command with you');
    expect(only(passRound(state).events, 'resolve')).toEqual([]);
  });
  it('can call a summon and build a chain from now on', () => {
    const state = aged(battle([fighter('Hollowulf', { spd: 900 }), dummy(800)], [dummy(1)]));
    state.momentum[0] = 100;
    const called = act(state, unleash());
    expect(only(called.events, 'summon')).toMatchObject([{ how: 'comes', summon: { kind: 'shade' } }]);
    expect(only(passRound(called.state).events, 'summon')).toMatchObject([{ how: 'acts' }]);
  });
  it('plays a late move that was written down without an id', () => {
    const state = aged(battle([dummy(900), dummy(800)], [dummy(1)]));
    unit(state, 'a1').late = [{ name: 'Something Old', style: 'melee', element: 'tide', boost: 1, target: 'b0', effects: [{ kind: 'hit', power: 1 }] }];
    const { events } = act(state, defend);
    expect(only(events, 'damage').some(({ unit: id, by }) => id === 'b0' && by === 'a1')).toBe(true);
  });
});
