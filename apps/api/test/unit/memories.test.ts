import { describe, expect, it } from 'vitest';
import type { BattleEvent } from '@hollowtide/contracts';
import type { BattleState, Unit } from '../../src/engine/types.js';
import { featsOf, withFeats } from '../../src/modules/battle/feats.js';
import { memoriesOf, remember } from '../../src/modules/battle/memory.js';

const unit = (id: string, hp = 10) => ({ id, side: id.startsWith('b') ? 1 : 0, speciesId: 2101, hp, fainted: hp <= 0 }) as unknown as Unit;
const battle = (changes: Partial<BattleState> = {}, units = [unit('a1'), unit('a2'), unit('b1'), unit('b2')]) => ({ units, round: 3, winner: 0, ...changes }) as unknown as BattleState;
const event = (value: object) => value as BattleEvent;
const damage = (by: string, target: string, amount: number, source = 'hit') => event({ t: 'damage', by, unit: target, amount, absorbed: 0, source, effect: 'normal', crit: false });

describe('what one unit did', () => {
  const events = [
    damage('a1', 'b1', 30), damage('a1', 'b2', 5, 'splash'), damage('a1', 'a1', 7, 'recoil'), damage('b1', 'a1', 12), damage('b1', 'a1', 4, 'thorns'), damage('b1', 'a2', 9),
    event({ t: 'tick', by: 'a2', unit: 'b1', amount: 3, kind: 'poison' }), event({ t: 'tick', unit: 'a2', amount: 2, kind: 'burn' }),
    event({ t: 'heal', by: 'a2', unit: 'a1', amount: 11 }), event({ t: 'barrier', by: 'a2', unit: 'a1', amount: 6 }), event({ t: 'heal', unit: 'a1', amount: 1 }),
    event({ t: 'break', by: 'a1', unit: 'b1' }), event({ t: 'break', by: 'b1', unit: 'a1' }), event({ t: 'reaction', by: 'a1', unit: 'b1', id: 'steam' }),
    event({ t: 'status', by: 'a2', unit: 'b1', kind: 'poison' }), event({ t: 'status', by: 'a2', unit: 'b2', kind: 'sleep' }), event({ t: 'status', by: 'a2', unit: 'b2', kind: 'burn' }), event({ t: 'status', by: 'b1', unit: 'a1', kind: 'chill' }),
    event({ t: 'faint', by: 'a1', unit: 'b1' }), event({ t: 'faint', by: 'b2', unit: 'a2' }), event({ t: 'faint', unit: 'b2' }),
  ];
  const state = withFeats(battle(), events);
  it('is counted for the one who did it', () => {
    expect(featsOf(state, 'a1')).toEqual({ dealt: 35, taken: 23, healed: 1, shielded: 0, knockouts: 1, guards: 1, struck: 1, poisoned: 0, slept: 0, chilled: 0, reactions: 1, falls: 0 });
    expect(featsOf(state, 'a2')).toEqual({ dealt: 3, taken: 11, healed: 11, shielded: 6, knockouts: 0, guards: 0, struck: 1, poisoned: 1, slept: 1, chilled: 0, reactions: 0, falls: 1 });
    expect(featsOf(state, 'b1')).toMatchObject({ dealt: 25, taken: 33, guards: 1, chilled: 1 });
  });
  it('adds up over the steps of a battle', () => {
    expect(featsOf(withFeats(state, events), 'a1')).toMatchObject({ dealt: 70, knockouts: 2 });
    expect(withFeats(state, events).feats).toMatchObject({ guardsBroken: 2, healed: 24 });
  });
  it('counts what glass took as shielding, and threads only as the healing they become', () => {
    const caught = (how: string, amount: number) => event({ t: 'caught', unit: 'a1', by: 'a2', how, amount, left: 3 });
    const { feats } = withFeats(battle(), [caught('glass', 8), caught('threads', 5), event({ t: 'heal', by: 'a2', unit: 'a1', amount: 5, via: 'threads' })]);
    expect(feats).toMatchObject({ shielded: 8, healed: 5, units: { a2: { shielded: 8, healed: 5 } } });
  });
  it('credits a storm only when it strikes a foe', () => {
    const struck = (target: string) => featsOf(withFeats(battle(), [damage('a1', target, 20, 'storm')]), 'a1').dealt;
    expect([struck('b1'), struck('a2'), struck('a1')]).toEqual([20, 0, 0]);
  });
  it('is zero for a battle stored before the update', () => {
    const old = battle({ feats: { guardsBroken: 4, weaknessHits: 0, healed: 0, shielded: 0, finishers: 0 } });
    expect(featsOf(old, 'a1').dealt).toBe(0);
    expect(withFeats(old, [damage('a1', 'b1', 5)]).feats).toMatchObject({ guardsBroken: 4, units: { a1: { dealt: 5 } } });
  });
});

describe('what it remembers', () => {
  const fainted = [unit('a1'), unit('a2', 0), unit('b1', 0)];
  it('is the win for the whole team, also for who fell', () => {
    for (const id of ['a1', 'a2']) expect(memoriesOf(battle({}, fainted), id, null)).toMatchObject({ wins: 1, long: 0 });
  });
  it('is the last one standing only when it was alone at the end', () => {
    expect(memoriesOf(battle({}, fainted), 'a1', null).lastStanding).toBe(1);
    expect(memoriesOf(battle({}, fainted), 'a2', null).lastStanding).toBe(0);
    expect(memoriesOf(battle(), 'a1', null).lastStanding).toBe(0);
    expect(memoriesOf(battle({}, [unit('a1'), unit('b1', 0)]), 'a1', null).lastStanding).toBe(0);
  });
  it.each([['springTide', 'rains'], ['kilnHeat', 'heats'], ['thunderhead', 'storms']] as const)('is the %s it won in', (weather, key) => {
    expect(memoriesOf(battle(), 'a1', weather)).toMatchObject({ [key]: 1 });
    expect(memoriesOf(battle({ winner: 1 }), 'a1', weather)[key]).toBeUndefined();
  });
  it('is a long battle from round 8 on', () => expect([7, 8, 12].map((round) => memoriesOf(battle({ round }), 'a1', null).long)).toEqual([0, 1, 1]));
  it('keeps what it did in a lost battle, but no win', () => {
    const lost = withFeats(battle({ winner: 1, round: 9 }), [event({ t: 'break', by: 'a1', unit: 'b1' })]);
    expect(remember({ wins: 5, guards: 2 }, memoriesOf(lost, 'a1', 'springTide'))).toEqual({ wins: 5, guards: 3 });
  });
});
