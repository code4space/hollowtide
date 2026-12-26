import { describe, expect, it } from 'vitest';
import { REACTION_MOMENTUM, REACTIONS, SPLASH_OF_CONDUCT } from '../../src/content/reactions.js';
import { WEATHER_ROUNDS, WEATHERS, weatherKind } from '../../src/content/weather.js';
import type { Element, StatusKind, WeatherId } from '@hollowtide/contracts';
import { averageDamage, critChance, expectedDamage } from '../../src/engine/damage.js';
import { act, attack, battle, begin, cast, conditions, defend, dummy, fighter, hitsOn, only, passRound, say, unit, until } from './combat-kit.js';

const KINDS = Object.keys(REACTIONS) as StatusKind[];
const striker = (element: Element) => dummy(900, { elements: [element] });
// Frost is neither weak nor strong against most
const target = (spd: number) => dummy(spd, { elements: ['gloom'], stats: { hp: 40000, atk: 60, def: 100, spd } });
function setOff(kind: StatusKind, element: Element = REACTIONS[kind].trigger, seed = 11) {
  const state = battle([striker(element), dummy(5, { elements: ['bloom'] })], [target(3), target(2), target(1)], { seed });
  unit(state, 'b0').status = { kind, turns: 3 };
  const plain = structuredClone(state);
  unit(plain, 'b0').status = null;
  return { before: state, plain, ...act(state, attack()), calm: act(plain, attack()) };
}

describe('reactions', () => {
  it.each(KINDS)('%s meets its trigger, is named, and only a burn stays', (kind) => {
    const { events, state: after, calm } = setOff(kind);
    const { id, name } = REACTIONS[kind];
    expect(only(events, 'reaction')).toEqual([{ t: 'reaction', unit: 'b0', id, name, by: 'a0' }]);
    expect(unit(after, 'b0').status?.kind).toBe(kind === 'burn' ? 'burn' : undefined);
    expect(only(calm.events, 'reaction')).toEqual([]);
  });
  it.each(KINDS)('%s is left alone by any other element', (kind) => {
    const others = (['tide', 'ember', 'gale', 'stone', 'lumen', 'bloom'] as Element[]).filter((element) => element !== REACTIONS[kind].trigger);
    for (const element of others) expect(only(setOff(kind, element).events, 'reaction')).toEqual([]);
  });
  it('gives Momentum', () => {
    const { state, calm } = setOff('chill');
    expect(state.momentum[0]).toBe(calm.state.momentum[0] + REACTION_MOMENTUM);
  });
  it.each(KINDS)('%s makes the hit stronger', (kind) => {
    const { before, plain } = setOff(kind);
    const blow = { element: REACTIONS[kind].trigger, power: 1 };
    const [with_, without] = [before, plain].map((each) => expectedDamage(each, unit(each, 'a0'), unit(each, 'b0'), blow));
    expect(with_! / without!).toBeCloseTo(1 + REACTIONS[kind].more);
  });
  it('Wildfire carries the burn to the others', () => {
    const { state } = setOff('burn');
    expect(['b0', 'b1', 'b2'].map((id) => unit(state, id).status?.kind)).toEqual(['burn', 'burn', 'burn']);
  });
  it('Shatter chips one more Guard', () => {
    const { state, calm } = setOff('chill');
    expect(unit(state, 'b0').guard).toBe(unit(calm.state, 'b0').guard - 1);
  });
  it('Conduct sends most of it to the others', () => {
    const { events } = setOff('shock');
    const [main] = hitsOn(events, 'b0');
    for (const id of ['b1', 'b2']) expect(hitsOn(events, id)).toMatchObject([{ source: 'reaction', by: 'a0', amount: Math.round(main!.amount * SPLASH_OF_CONDUCT) }]);
  });
  it('Flashpoint takes all the poison that was left', () => {
    const { events } = setOff('poison');
    expect(hitsOn(events, 'b0').find(({ source }) => source === 'reaction')).toMatchObject({ amount: Math.round(40000 * 0.08) * 3 });
  });
  it('Rude Awakening leaves a Mark', () => {
    const { events } = setOff('sleep');
    expect(only(events, 'condition')).toMatchObject([{ unit: 'b0', id: 'marked', turns: 2 }]);
  });
});

describe('weather', () => {
  const hit = (weather: Parameters<typeof begin>[2] = {}, element: Element = 'gale') => {
    const state = battle([dummy(900)], [dummy()], weather);
    return expectedDamage(state, unit(state, 'a0'), unit(state, 'b0'), { element, power: 1 });
  };
  it('helps its two elements by a fifth and nobody else', () => {
    expect(hit({ weather: 'springTide' }, 'tide') / hit({}, 'tide')).toBeCloseTo(1.2);
    expect(hit({ weather: 'springTide' }, 'frost') / hit({}, 'frost')).toBeCloseTo(1.2);
    expect(hit({ weather: 'springTide' }, 'ember') / hit({}, 'ember')).toBeCloseTo(1);
  });
  it.each(Object.keys(WEATHERS) as WeatherId[])('%s is described in two full sentences', (id) => {
    expect(weatherKind(id).description).toMatch(/^[A-Z][a-z]+ and [A-Z][a-z]+ hit 20% harder\. [A-Z][^.]+\.$/);
  });
  it('blows over after its rounds, and says so once', () => {
    let { state, events } = begin([dummy(900)], [dummy()], { weather: 'overgrowth' });
    expect(only(events, 'weather')).toMatchObject([{ weather: { id: 'overgrowth', roundsLeft: WEATHER_ROUNDS } }]);
    const heard = [];
    while (state.round < 7) {
      ({ state, events } = passRound(state));
      heard.push(...only(events, 'weather').map(({ weather }) => [state.round, weather]));
    }
    expect(heard).toEqual([[WEATHER_ROUNDS + 1, null]]);
  });
  it('is replaced by a new one and cleared by Halcyon Days', () => {
    const state = battle([fighter('Halcyora', { spd: 900 }), fighter('Kilnadillo', { spd: 700 })], [dummy()], { weather: 'longDusk' });
    const cleared = act(state, cast('halcyonDays', 'a0'));
    expect(cleared.state.weather).toBeNull();
    expect(act(until(cleared.state, 'a1').state, cast('bankTheCoals', 'a1')).state.weather).toEqual({ id: 'kilnHeat', rounds: WEATHER_ROUNDS });
  });
  it('Spring Tide puts out burns and lets none catch', () => {
    const state = battle([fighter('Nimbaram', { spd: 900 }), fighter('Slagbuck', { spd: 800 })], [dummy()]);
    unit(state, 'a1').status = { kind: 'burn', turns: 3 };
    const wet = act(state, cast('rainShare', 'a0')).state;
    expect(unit(wet, 'a1').status).toBeNull();
    expect(only(act(wet, cast('stoke')).events, 'status')).toEqual([]);
  });
  it('Spring Tide is hard on anyone slow', () => {
    const taken = (weather?: 'springTide', slow?: 'chill' | 'spdDown') => {
      const state = battle([dummy(900)], [dummy()], { weather });
      const foe = unit(state, 'b0');
      if (slow === 'chill') foe.status = { kind: 'chill', turns: 3 };
      if (slow === 'spdDown') foe.conditions = [{ id: 'spdDown', turns: 2, amount: 0.3, since: -1, by: 'a0' }];
      return expectedDamage(state, unit(state, 'a0'), foe, { element: 'gale', power: 1 });
    };
    expect(taken('springTide', 'chill') / taken('springTide')).toBeCloseTo(1.15);
    expect(taken('springTide', 'spdDown') / taken('springTide')).toBeCloseTo(1.15);
    expect(taken(undefined, 'chill') / taken()).toBeCloseTo(1);
  });
  it('Kiln Heat makes barriers thinner', () => {
    const barrier = (weather?: 'kilnHeat') => unit(act(battle([dummy(900)], [dummy()], { weather }), defend).state, 'a0').barrier;
    expect(barrier('kilnHeat') / barrier()).toBeCloseTo(0.7, 1);
  });
  it('a Thunderhead raises every critical chance', () => {
    const chance = (weather?: 'thunderhead') => {
      const state = battle([dummy(900)], [dummy()], { weather });
      return critChance(state, unit(state, 'b0'), unit(state, 'a0'), { element: 'gale', power: 1 });
    };
    expect(chance('thunderhead') - chance()).toBeCloseTo(0.06);
  });
  it('Overgrowth feeds healing and poison', () => {
    const [plain, lush] = [undefined, 'overgrowth' as const].map((weather) => {
      const state = battle([fighter('Regalamp', { spd: 900 })], [dummy()], { weather, commands: [['mend'], null] });
      Object.assign(unit(state, 'a0'), { hp: 1000 });
      unit(state, 'b0').status = { kind: 'poison', turns: 3 };
      const { events } = act(state, say('mend', 'a0'));
      return [only(events, 'heal')[0]!.amount, only(act(act(state, defend).state, defend).events, 'tick').concat(only(act(state, defend).events, 'tick'))[0]!.amount];
    });
    expect(lush![0]! / plain![0]!).toBeCloseTo(1.3);
    expect(lush![1]! / plain![1]!).toBeCloseTo(1.3);
  });
  it('the Long Dusk holds statuses for one more turn', () => {
    const turns = (weather?: 'longDusk') => only(act(battle([fighter('Slagbuck', { spd: 900 })], [dummy()], { weather }), cast('stoke')).events, 'status')[0]!.turns;
    expect(turns('longDusk')).toBe(turns() + 1);
    const marked = (weather?: 'longDusk') => only(act(battle([fighter('Lampincer', { spd: 900 })], [dummy()], { weather }), cast('guidingBeam')).events, 'condition').find(({ id }) => id === 'marked')!.turns;
    expect(marked('longDusk')).toBe(marked() + 1);
  });
  it('is part of the average that the AI and the forecast use', () => {
    const state = battle([dummy(900)], [dummy()], { weather: 'thunderhead' });
    const blow = { element: 'gale' as const, power: 1 };
    const [me, foe] = [unit(state, 'a0'), unit(state, 'b0')];
    expect(averageDamage(state, me, foe, blow)).toBeCloseTo(expectedDamage(state, me, foe, blow) * 1.07);
    expect(conditions(foe)).toEqual([]);
  });
});
