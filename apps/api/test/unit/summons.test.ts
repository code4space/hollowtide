import { describe, expect, it } from 'vitest';
import type { BattleEvent, SummonId } from '@hollowtide/contracts';
import type { SkillEffect } from '../../src/content/effects.js';
import { KITS } from '../../src/content/kits.js';
import type { KitId } from '../../src/content/roster.js';
import { SUMMONS } from '../../src/content/summons.js';
import { ultimateOf } from '../../src/content/skills.js';
import type { BattleState } from '../../src/engine/types.js';
import { battleView } from '../../src/engine/view.js';
import { checkSound, checkWords } from './ability-kit.js';
import { act, attack, average, battle, cast, condition, defend, dummy, fighter, lastOf, only, passRound, slotOf, unit, unleash } from './combat-kit.js';

const IDS = Object.keys(SUMMONS) as SummonId[];
// Neither weak to a spark, a shade nor an ember
const foe = (spd: number) => dummy(spd, { elements: ['venom'] });
const field = (terms: Parameters<typeof battle>[2] = {}) => battle([dummy(900), dummy(800)], [foe(3), foe(2), foe(1)], terms);
// Already there, as if called a moment ago
function called(kind: SummonId, rounds = 3, by = 'a0', state = field()): BattleState {
  const side = by.startsWith('a') ? 0 : 1;
  state.summons = [...(state.summons ?? []), { id: `${by}:${kind}`, kind, side, by, rounds, boost: 1 }];
  return state;
}
const told = (events: BattleEvent[]) => only(events, 'summon').map(({ how, summon }) => `${summon.kind} ${how} ${summon.rounds}`);
// What happens before anybody has a turn
const dawn = (events: BattleEvent[]) => { const from = events.findIndex(({ t }) => t === 'round'); return events.slice(from, events.findIndex(({ t }, i) => i > from && t === 'turn')); };
const effectIn = <K extends SkillEffect['kind']>(id: SummonId, kind: K) => SUMMONS[id].effects.find((effect): effect is Extract<SkillEffect, { kind: K }> => effect.kind === kind)!;

describe('every summon', () => {
  it.each(IDS)('%s acts at the start of each round, then leaves', (kind) => {
    let state = called(kind, 2);
    for (const id of ['a0', 'a1']) unit(state, id).hp = 2000;
    const first = passRound(state);
    expect(told(dawn(first.events))).toEqual([`${kind} acts 1`]);
    const second = passRound(first.state);
    expect(told(dawn(second.events))).toEqual([`${kind} acts 0`, `${kind} leaves 0`]);
    expect(second.state.summons).toEqual([]);
    state = second.state;
    expect(told(passRound(state).events)).toEqual([]);
    for (const step of [first, second]) checkSound(step.state, step.events);
  });
  it.each(IDS)('%s leaves with whoever called it', (kind) => {
    const state = called(kind, 3, 'a1');
    Object.assign(unit(state, 'a1'), { hp: 1, barrier: 0 });
    const turn = act(act(state, defend).state, defend).state;
    Object.assign(unit(turn, 'a1'), { barrier: 0 });
    const { state: after, events } = act(turn, attack('a1'));
    expect(only(events, 'faint')).toMatchObject([{ unit: 'a1' }]);
    expect(told(events)).toEqual([`${kind} leaves 3`]);
    expect(after.summons).toEqual([]);
    expect(told(passRound(after).events)).toEqual([]);
  });
  it.each(IDS)('%s does what its card says', (kind) => {
    const { name, description, effects } = SUMMONS[kind];
    checkWords(description, effects);
    expect(name + description).not.toMatch(/\u2014|\.$/);
  });
  it.each(IDS)('%s is called by somebody', (kind) => {
    const callers = (Object.keys(KITS) as KitId[]).filter((kit) => JSON.stringify(KITS[kit]).includes(`"kind":"summon","id":"${kind}"`));
    expect(callers.length).toBeGreaterThan(0);
  });
});

describe('what they do', () => {
  const blows = (events: BattleEvent[]) => only(dawn(events), 'damage').filter(({ source }) => source === 'summon');
  const rounds = (kind: SummonId, change: (state: BattleState) => void = () => {}) => Array.from({ length: 60 }, (_, seed) => {
    const state = called(kind);
    state.rng = seed * 7919 + 1;
    change(state);
    return passRound(state).events;
  });
  it('the Swarm stings three times, anywhere, and gives Momentum', () => {
    const all = rounds('swarm');
    const { shots } = effectIn('swarm', 'volley');
    for (const events of all) {
      expect(blows(events)).toHaveLength(shots);
      expect(only(dawn(events), 'momentum')).toHaveLength(1);
    }
    expect(new Set(all.flatMap((events) => blows(events).map(({ unit: id }) => id)))).toEqual(new Set(['b0', 'b1', 'b2']));
    const state = called('swarm');
    const quiet = passRound(field()).state.momentum[0];
    expect(passRound(state).state.momentum[0] - quiet).toBe(effectIn('swarm', 'momentum').amount);
  });
  it('the Old Pack strikes one foe hard, any of them', () => {
    const all = rounds('shade').map(blows);
    for (const hits of all) expect(hits).toMatchObject([{ by: 'a0' }]);
    expect(new Set(all.map(([hit]) => hit!.unit))).toEqual(new Set(['b0', 'b1', 'b2']));
    const sting = average(rounds('swarm').flatMap(blows).map(({ amount }) => amount));
    expect(average(all.map(([hit]) => hit!.amount)) / sting).toBeCloseTo(effectIn('shade', 'volley').power / effectIn('swarm', 'volley').power, 0);
  });
  it('the Snowman stands before the weakest, in time for the round', () => {
    const state = called('snowman');
    unit(state, 'a1').hp = 1500;
    const { state: after, events } = passRound(state);
    expect(only(dawn(events), 'barrier')).toMatchObject([{ unit: 'a1', by: 'a0' }]);
    const late = act(after, defend);
    expect(unit(late.state, 'a1').barrier).toBeGreaterThan(0);
  });
  it('the Small Sun warms everybody who stands', () => {
    const state = called('smallSun');
    for (const id of ['a0', 'a1']) unit(state, id).hp = 1000;
    const { share } = effectIn('smallSun', 'heal');
    expect(only(dawn(passRound(state).events), 'heal')).toMatchObject(['a0', 'a1'].map((id) => ({ unit: id, amount: 4000 * share, hp: 1000 + 4000 * share })));
  });
  it('the Pinwheel spits at one, and may burn any of them', () => {
    const all = rounds('pinwheel');
    for (const events of all) expect(blows(events)).toHaveLength(1);
    const burned = all.flatMap((events) => only(dawn(events), 'status')).length / (all.length * 3);
    expect(Math.abs(burned - effectIn('pinwheel', 'status').chance)).toBeLessThan(0.1);
  });
  it('never strike somebody who hides, and can end the battle', () => {
    for (const events of rounds('swarm', (state) => { unit(state, 'b0').hidden = true; })) {
      // It hides until its own turn, which comes later
      if (!only(events.slice(0, events.findIndex(({ t }) => t === 'round')), 'turn').some(({ unit: id }) => id === 'b0')) expect(blows(events).some(({ unit: id }) => id === 'b0')).toBe(false);
    }
    const state = called('shade');
    for (const id of ['b1', 'b2']) Object.assign(unit(state, id), { hp: 0, fainted: true });
    state.order = ['a0', 'a1'];
    Object.assign(unit(state, 'b0'), { hp: 1, barrier: 0 });
    const { state: over, events } = passRound(state);
    expect(over.winner).toBe(0);
    expect(events.at(-1)).toEqual({ t: 'end', winner: 0 });
  });
  it('spend nothing their caller stored, and wake no counter', () => {
    const state = called('shade');
    unit(state, 'a0').next = { power: 1, crit: true, guard: 1, hits: 0 };
    for (const id of ['b0', 'b1', 'b2']) unit(state, id).conditions = [condition('counter', 1, 9, id), condition('thorns', 1, 9, id)];
    const { state: after, events } = passRound(state);
    expect(unit(after, 'a0').next).toEqual({ power: 1, crit: true, guard: 1, hits: 0 });
    expect(only(dawn(events), 'damage').filter(({ unit: id }) => id.startsWith('a'))).toEqual([]);
  });
});

describe('calling one', () => {
  it.each([['filabee', 'swarm'], ['hollowulf', 'shade'], ['glasshush', 'snowman']] as [KitId, SummonId][])('the ultimate of %s brings the %s, for the rounds it names', (kit, kind) => {
    const state = battle([fighter(lastOf(kit), { spd: 900 }), dummy(800)], [dummy(1)]);
    state.momentum[0] = 100;
    const { rounds } = ultimateOf({ kit }).effects.find((effect): effect is Extract<SkillEffect, { kind: 'summon' }> => effect.kind === 'summon')!;
    const step = act(state, unleash(ultimateOf({ kit }).target === 'enemy' ? 'b0' : 'a0'));
    expect(told(step.events)).toEqual([`${kind} comes ${rounds}`]);
    expect(step.state.summons).toMatchObject([{ id: `a0:${kind}`, by: 'a0', side: 0, rounds }]);
    let [now, acted] = [step.state, 0];
    for (let i = 0; i < rounds + 2; i++) {
      const next = passRound(now);
      acted += told(next.events).filter((text) => text.includes('acts')).length;
      now = next.state;
    }
    expect(acted).toBe(rounds);
  });
  it.each([['halcyora', 'smallSun'], ['fizzard', 'pinwheel']] as [KitId, SummonId][])('the signature of %s brings the %s', (kit, kind) => {
    const state = battle([fighter(lastOf(kit), { spd: 900 }), dummy(700)], [dummy(1)]);
    expect(told(act(state, cast(slotOf(lastOf(kit), 2).id, 'a0')).events)).toEqual([expect.stringMatching(new RegExp(`^${kind} comes`))]);
  });
  it('again keeps one of each kind, for the full time', () => {
    const state = called('smallSun', 1);
    const sun = battle([fighter('Halcyora', { spd: 900 }), dummy(700)], [dummy(1)]);
    sun.summons = state.summons;
    const after = act(sun, cast(slotOf(lastOf('halcyora'), 2).id, 'a0')).state;
    expect(after.summons).toMatchObject([{ id: 'a0:smallSun', rounds: 3 }]);
  });
  it('lets two callers and two kinds stand side by side', () => {
    const state = called('smallSun', 3, 'a1', called('smallSun', 3, 'a0', called('swarm', 3, 'b0')));
    const { events } = passRound(state);
    expect(told(dawn(events))).toEqual(['swarm acts 2', 'smallSun acts 2', 'smallSun acts 2']);
    expect(only(dawn(events), 'damage').every(({ unit: id, by }) => id.startsWith('a') && by === 'b0')).toBe(true);
  });
  it('shows every side whose it is', () => {
    const state = called('shade', 2, 'b1');
    const see = (viewer: 0 | 1) => battleView(state, viewer, { id: 'x', mode: 'duel', version: 0, rewards: null, islandId: null }).summons;
    expect(see(0)).toEqual([{ id: 'b1:shade', kind: 'shade', name: 'Old Pack', description: SUMMONS.shade.description, side: 1, owner: 'b1', rounds: 2 }]);
    expect(see(1)).toMatchObject([{ side: 0, owner: 'b1' }]);
  });
  it('does not depend on what befalls the caller, as long as it stands', () => {
    const state = called('shade');
    Object.assign(unit(state, 'a0'), { status: { kind: 'sleep', turns: 9 }, conditions: [condition('muffled', 1, 9, 'b0')] });
    expect(told(dawn(passRound(state).events))).toEqual(['shade acts 2']);
  });
});
