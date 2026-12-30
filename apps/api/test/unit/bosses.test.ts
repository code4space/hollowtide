import { describe, expect, it } from 'vitest';
import { BELL, BOSS_RULES, FORGE, OMENS, SPORES, TIDE, WIND, type BossRuleId } from '../../src/content/bosses.js';
import { WARDEN_BEASTS } from '../../src/content/species.js';
import type { BattleEvent } from '@hollowtide/contracts';
import { expectedDamage } from '../../src/engine/damage.js';
import { nextRound } from '../../src/engine/order.js';
import type { BattleState } from '../../src/engine/types.js';
import { battleView } from '../../src/engine/view.js';
import { act, attack, battle, conditions, defend, dummy, fighter, hitsOn, only, passRound, unit, until } from './combat-kit.js';

const RULES = Object.keys(BOSS_RULES) as BossRuleId[];
const versus = (rule: BossRuleId, element: 'gale' | 'spark' | 'tide' = 'gale') =>
  battle([dummy(900, { elements: [element] }), dummy(800, { elements: [element] })], [dummy(2, { name: 'Beast' }), dummy(1)], { boss: rule, seed: 5 });
const bossOf = (state: BattleState) => battleView(state, 0, { id: 'x', mode: 'adventure', version: 0, rewards: null, islandId: null }).boss!;
const bossHits = (events: BattleEvent[]) => only(events, 'damage').filter(({ source }) => source === 'boss');

// Rounds until the big move lands, and what was said before
function untilLanding(from: BattleState, meddle: (state: BattleState) => void = () => undefined) {
  let state = from;
  let warned = false;
  for (let i = 0; i < 12; i++) {
    warned = bossOf(state).omen !== null;
    if (warned) meddle(state);
    const step = passRound(state);
    state = step.state;
    if (bossHits(step.events).length) return { round: state.round, warned, state, events: step.events };
  }
  return null;
}

describe('a giant health bar', () => {
  it('loses no giant shares to poison and seeds', () => {
    const giant = (boss?: 'heldTide') => battle([dummy(900), dummy(800)], [fighter('Thalassar', { spd: 1, stats: { hp: 40000, atk: 60, def: 100, spd: 1 } })], { boss });
    const tick = (state: BattleState) => { unit(state, 'b0').status = { kind: 'poison', turns: 3 }; return only(passRound(state).events, 'tick')[0]!.amount; };
    expect(tick(giant())).toBe(40000 * 0.08);
    expect(tick(giant('heldTide'))).toBe(4000 * 1.3 * 0.08);
  });
});

describe('what a round starts with', () => {
  it('muffles everybody for one turn, whoever is first', () => {
    let { state } = untilLanding(versus('tollingBell'))!;
    const muffled = () => ['a0', 'a1'].filter((id) => conditions(unit(state, id)).includes('muffled'));
    expect(muffled()).toEqual(['a0', 'a1']);
    state = act(state, defend).state;
    expect(muffled()).toEqual(['a1']);
    state = act(state, defend).state;
    expect(muffled()).toEqual([]);
  });
});

describe('every Warden', () => {
  it.each(RULES)('%s announces its big move a round ahead', (rule) => {
    const landing = untilLanding(versus(rule))!;
    expect(landing.warned).toBe(true);
    expect(landing.round).toBeLessThanOrEqual(6);
    expect(bossHits(landing.events)).toHaveLength(2);
    expect(only(landing.events, 'boss').at(0)!.text).toContain(OMENS[rule].lands);
  });
  it.each(RULES)('%s can be stopped by breaking its Guard, and is left open', (rule) => {
    let state = versus(rule, 'spark');
    while (!bossOf(state).omen) state = passRound(state).state;
    state = until(state, 'a0').state;
    unit(state, 'b0').guard = 1;
    const { events, state: after } = act(state, attack());
    expect(only(events, 'boss').map(({ text }) => text)).toContain(OMENS[rule].stopped);
    expect(bossOf(after).omen).toBeNull();
    expect(conditions(unit(after, 'b0'))).toContain('marked');
    expect(bossHits(passRound(after).events)).toEqual([]);
  });
  it.each(RULES)('%s loses defence and Guard in its second phase', (rule) => {
    const state = versus(rule);
    const { def, maxGuard, maxHp } = unit(state, 'b0');
    unit(state, 'b0').hp = maxHp / 2 + 1;
    const { events, state: after } = act(state, attack());
    expect(only(events, 'boss').some(({ boss, text }) => boss.phase === 2 && text === BOSS_RULES[rule].phaseText)).toBe(true);
    expect(unit(after, 'b0').def).toBe(Math.round(def * 0.75));
    expect(unit(after, 'b0')).toMatchObject({ maxGuard: maxGuard - 1, guard: maxGuard - 1 });
    expect(BOSS_RULES[rule].describe(1)).not.toBe(BOSS_RULES[rule].describe(2));
  });
  it('has a kit nobody else has', () => expect(new Set(WARDEN_BEASTS.map(({ kit }) => kit)).size).toBe(RULES.length));
});

describe('Warden rules', () => {
  it('the bell hits the team and Muffles it', () => {
    const { state, events } = untilLanding(versus('tollingBell'))!;
    expect(bossHits(events)).toMatchObject([{ amount: 4000 * BELL.damage }, { amount: 4000 * BELL.damage }]);
    expect(conditions(unit(state, 'a0'))).toContain('muffled');
  });
  it('spores poison the healthiest and feed the beast', () => {
    const state = versus('creepingSpores');
    expect(state.units.filter((each) => each.status?.kind === 'poison').map(({ side }) => side)).toEqual([0]);
    unit(state, 'b0').hp = 3000;
    const { events } = passRound(state);
    const [tick] = only(events, 'tick');
    expect(events).toContainEqual(expect.objectContaining({ t: 'heal', unit: 'b0', amount: tick!.amount }));
  });
  it('the lily hits the sick harder', () => {
    const { events } = untilLanding(versus('creepingSpores'), (state) => {
      unit(state, 'a0').status = { kind: 'poison', turns: 9 };
      unit(state, 'a1').status = { kind: 'chill', turns: 9 };
    })!;
    expect(bossHits(events).map(({ amount }) => amount)).toEqual([4000 * (SPORES.damage + SPORES.poisoned), 4000 * SPORES.damage]);
  });
  it('the forge cycle changes what the beast takes', () => {
    let state = versus('forgeCycle');
    const damage = (id: string) => expectedDamage(state, unit(state, 'a0'), unit(state, id), { power: 1, element: 'gale' });
    const taken = () => damage('b0') / damage('b1');
    expect(taken()).toBeCloseTo(FORGE.molten.takes);
    for (let i = 0; i < FORGE.rounds[1]; i++) state = passRound(state).state;
    expect(taken()).toBeCloseTo(FORGE.tempered.takes);
  });
  it('a headwind reverses the order, then turns back', () => {
    let state = versus('turningWind');
    const orders: string[] = [];
    for (let i = 0; i < 6; i++) {
      orders.push(state.order[0]!);
      const foretold = nextRound(state).map(({ id }) => id);
      state = passRound(state).state;
      expect(state.order).toEqual(foretold);
    }
    expect(orders).toEqual(['a0', 'a0', 'b1', 'b1', 'a0', 'a0']);
  });
  it('the gale punishes the last to act in phase two', () => {
    const state = versus('turningWind');
    state.boss!.phase = 2;
    expect(bossHits(passRound(state).events)).toMatchObject([{ unit: 'a1', amount: Math.round(4000 * WIND.damage) }]);
  });
  it('the wave is held back once a round by a weakness hit', () => {
    let state = versus('heldTide', 'spark');
    const { count } = state.boss!;
    state = act(state, attack()).state;
    expect(state.boss!.count).toBe(count - 1);
    unit(state, 'b0').guard = 3;
    expect(act(state, attack()).state.boss!.count).toBe(count - 1);
  });
  it('the wave empties its gauge when it breaks', () => {
    const { state, round } = untilLanding(versus('heldTide'))!;
    expect(round).toBe(TIDE.top[1] / TIDE.rise);
    expect(state.boss!.count).toBe(0);
    expect(bossOf(state).gauge).toEqual({ value: 0, max: TIDE.top[1] });
  });
  it('says goodbye when it falls', () => {
    const state = versus('tollingBell');
    unit(state, 'b0').hp = 1;
    const { events, state: after } = act(state, attack());
    expect(only(events, 'boss').at(-1)!.boss).toMatchObject({ notice: BOSS_RULES.tollingBell.endText, omen: null });
    expect(only(until(after, 'a1').events, 'boss')).toEqual([]);
    expect(only(passRound(after).events, 'boss')).toEqual([]);
    expect(hitsOn(passRound(act(after, defend).state).events, 'a0')).toEqual([]);
  });
});
