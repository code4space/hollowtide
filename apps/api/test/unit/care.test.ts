import { describe, expect, it } from 'vitest';
import { FUSE_GROWS } from '../../src/content/conditions.js';
import { applyAction } from '../../src/engine/battle.js';
import { expectedDamage } from '../../src/engine/damage.js';
import { activeUnit, barrierFor } from '../../src/engine/rules.js';
import type { BattleState } from '../../src/engine/types.js';
import { act, attack, battle, cast, condition, conditions, defend, dummy, effectOf, fighter, hitsOn, lastOf, only, passRound, unit, until } from './combat-kit.js';

const power = (state: BattleState, value: number, more: object = {}) => expectedDamage(state, unit(state, 'a0'), unit(state, 'b0'), { element: 'gale', power: value, ...more });

describe('care', () => {
  const ward = (name: string, over: object = {}, seed = 11) => {
    const state = battle([fighter(name, { spd: 900 }), dummy(700)], [dummy(2), dummy(1)], { seed });
    Object.assign(unit(state, 'a1'), { hp: 1000, ...over });
    return state;
  };
  it('turns healing nobody needs into a barrier', () => {
    const { state } = act(ward('Thimbloom', { hp: 3900 }), cast('nectar', 'a1'));
    expect(unit(state, 'a1')).toMatchObject({ hp: 4000, barrier: 4000 * effectOf('thimbloom', 0, 'heal').share - 100 });
  });
  it('gives back a share of what was lost since its last turn', () => {
    let state = ward('Dewmote', { hp: 4000 });
    unit(state, 'b0').atk = 900;
    state = act(until(state, 'b0').state, attack('a1')).state;
    state = until(state, 'a0').state;
    const lost = 4000 - unit(state, 'a1').hp;
    expect(lost).toBeGreaterThan(0);
    const { events } = act(state, cast('ebbBack', 'a1'));
    expect(only(events, 'heal')[0]).toMatchObject({ unit: 'a1', amount: Math.round(lost * effectOf('dewmote', 0, 'restore').share), by: 'a0' });
    expect(only(act(until(passRound(state).state, 'a0').state, cast('ebbBack', 'a1')).events, 'heal')[0]).toMatchObject({ amount: 0 });
  });
  it('moves everything bad to the healthiest foe', () => {
    const state = ward('Tonicat', { status: { kind: 'burn', turns: 2 }, conditions: [condition('defDown', 0.35, 2, 'b0'), condition('atkUp', 0.3, 2, 'a1')] });
    unit(state, 'b0').hp = 100;
    const after = act(state, cast('secondOpinion', 'a1')).state;
    expect(unit(after, 'a1')).toMatchObject({ status: null, conditions: [{ id: 'atkUp' }] });
    expect(unit(after, 'b1').status?.kind).toBe('burn');
    expect(conditions(unit(after, 'b1'))).toEqual(['defDown']);
    expect(unit(after, 'b0').status).toBeNull();
  });
  it('washes away what is harmful and leaves the rest', () => {
    const { state } = act(ward('Halcyora', { status: { kind: 'burn', turns: 3 }, conditions: [condition('defDown', 0.3), condition('regen', 0.07)] }), cast('halcyonDays', 'a1'));
    expect(unit(state, 'a1')).toMatchObject({ status: null, conditions: [{ id: 'regen' }] });
  });
  it('halves healing while Withered', () => {
    const healed = (over: object) => only(act(ward('Halcyora', over), cast('halcyonDays', 'a1')).events, 'heal')[0]!.amount;
    expect(healed({ conditions: [condition('withered', 0.5, 3, 'b0')] })).toBe(healed({}) / 2);
  });
  it('mends Guard and ends Broken', () => {
    const { state, events } = act(ward('Mosshenge', { broken: true, guard: 0 }), cast('mossBed', 'a1'));
    expect(only(events, 'recover')).toMatchObject([{ unit: 'a1' }]);
    expect(unit(state, 'a1')).toMatchObject({ broken: false, guard: 2 });
    expect(activeUnit(state)!.id).toBe('a1');
  });
  it('takes turns off cooldowns', () => {
    const state = ward('Regalamp');
    for (const slot of unit(state, 'a1').skills) slot.cooldown = 3;
    expect(unit(act(state, cast('royalJelly', 'a1')).state, 'a1').skills.map(({ cooldown }) => cooldown)).toEqual([0, 0, 0]);
  });
  it('shares the damage and loses a part of it', () => {
    let { state } = act(battle([fighter('Mosshenge', { spd: 900 }), dummy(800)], [dummy(500)]), cast('circleOfStones', 'a0'));
    state = until(state, 'b0').state;
    const { events } = act(state, attack('a1'));
    const [first, second] = [hitsOn(events, 'a1')[0]!, hitsOn(events, 'a0')[0]!];
    expect([first.source, second.source]).toEqual(['hit', 'link']);
    expect(Math.abs(first.amount - second.amount)).toBeLessThanOrEqual(1);
  });
});

describe('slow trouble', () => {
  it('seeds drain a foe and feed the weakest', () => {
    let { state } = act(battle([fighter('Mangrave', { spd: 900 }), dummy(800)], [dummy(500)]), cast('graveSeeds'));
    Object.assign(unit(state, 'a1'), { hp: 500 });
    const healed: number[] = [];
    for (let i = 0; i < 5; i++) {
      const round = passRound(state);
      state = round.state;
      const loss = hitsOn(round.events, 'b0').filter(({ source }) => source === 'seed');
      healed.push(loss.length);
      if (loss.length) expect(only(round.events, 'heal').find((event) => event.unit === 'a1')).toMatchObject({ amount: Math.round(unit(state, 'b0').maxHp * effectOf('mangrave', 0, 'condition').amount!), by: 'a0' });
    }
    expect(healed).toEqual([1, 1, 1, 0, 0]);
  });
  describe('a fuse', () => {
    const lit = (...others: ReturnType<typeof dummy>[]) => act(battle([fighter('Shortfuse', { spd: 900 }), dummy(800)], [dummy(5), ...others]), cast('litFuse')).state;
    const blast = (events: Parameters<typeof hitsOn>[0], id = 'b0') => hitsOn(events, id).filter(({ source }) => source === 'fuse');
    it('goes off after the next turn of its bearer, unless it is cured', () => {
      const waiting = until(lit(), 'b0');
      expect(blast(waiting.events)).toEqual([]);
      const { events, state } = act(waiting.state, defend);
      expect(blast(events)).toMatchObject([{ source: 'fuse', by: 'a0' }]);
      expect(conditions(unit(state, 'b0'))).toEqual([]);
      const cured = act(until(lit(fighter('Halcyora', { spd: 300 })), 'b1').state, cast('halcyonDays', 'b0')).state;
      expect(blast(passRound(cured).events)).toEqual([]);
    });
    it('grows with every hit its bearer takes', () => {
      const state = lit();
      const struck = act(state, attack()).state;
      const amount = (each: BattleState) => unit(each, 'b0').conditions.find(({ id }) => id === 'fuse')!.amount;
      expect(amount(struck) - amount(state)).toBeCloseTo(FUSE_GROWS);
    });
    it('jumps to another foe when its bearer falls, and ends with the last', () => {
      const state = lit(dummy(3));
      unit(state, 'b0').hp = 1;
      const { state: after } = act(state, attack());
      expect(conditions(unit(after, 'b1'))).toEqual(['fuse']);
      expect(blast(passRound(after).events, 'b1')).toHaveLength(1);
      const dying = until(lit(dummy(3)), 'b0').state;
      unit(dying, 'b0').hp = 1;
      const over = act(dying, attack('a1'));
      expect(only(over.events, 'faint')).toMatchObject([{ unit: 'b0' }]);
      expect(conditions(unit(over.state, 'b1'))).toEqual([]);
    });
  });
  it('the Muffled cannot use skills on their next turn, then can again', () => {
    let { state } = act(battle([fighter('Mopewing', { spd: 900 })], [fighter('Slagbuck')]), cast('dirge'));
    expect(() => act(state, cast('headlong', 'a0'))).toThrow(/Muffled/);
    state = act(state, defend).state;
    expect(() => act(until(state, 'b0').state, cast('headlong', 'a0'))).not.toThrow();
  });
  it('spreads poison from a target that has it', () => {
    const state = battle([fighter('Sporrow', { spd: 900 })], [dummy(3), dummy(2)]);
    const once = act(state, cast('sporeCloud')).state;
    expect([unit(once, 'b0').status?.kind, unit(once, 'b1').status]).toEqual(['poison', null]);
    unit(state, 'b0').status = { kind: 'poison', turns: 3 };
    expect(unit(act(state, cast('sporeCloud')).state, 'b1').status?.kind).toBe('poison');
  });
  it('hits every foe, then puts out every burn, and burning foes are hurt again', () => {
    const state = battle([fighter('Blazehart', { spd: 900 }), dummy(800)], [dummy(3), dummy(2)]);
    for (const id of ['a1', 'b1']) unit(state, id).status = { kind: 'burn', turns: 3 };
    const { events, state: after } = act(state, cast('backdraft', 'a0'));
    expect(only(events, 'damage').map((event) => event.unit)).toEqual(['b0', 'b1', 'b1']);
    expect(after.units.every(({ status }) => status === null)).toBe(true);
  });
  it('leaves a burning foe alone that shared damage has just felled', () => {
    const state = battle([fighter('Blazehart', { spd: 900 })], [dummy(3), dummy(2), dummy(1)]);
    for (const id of ['b0', 'b1']) unit(state, id).status = { kind: 'burn', turns: 3 };
    for (const id of ['b0', 'b1', 'b2']) unit(state, id).conditions = [condition('linked', 0.2, 2, 'b0')];
    const plain = act(state, cast('backdraft', 'a0')).events;
    const before = hitsOn(plain.slice(0, plain.findIndex(({ t }) => t === 'cured')), 'b1').reduce((sum, { amount }) => sum + amount, 0);
    unit(state, 'b1').hp = before + 1;
    const { events } = act(state, cast('backdraft', 'a0'));
    expect(only(events, 'faint').map((event) => event.unit)).toEqual(['b1']);
    expect(only(events, 'cured').map((event) => event.unit)).toEqual(['b0']);
  });
});

describe('conditions', () => {
  it('last for the turns they promise, not counting the turn they began', () => {
    let { state } = act(battle([fighter('Amethowl', { spd: 900 })], [dummy()]), cast('crystalResonance', 'a0'));
    for (let i = 0; i < 3; i++) {
      expect(conditions(unit(state, 'a0'))).toEqual(['defUp']);
      state = until(state, 'a0').state;
      expect(conditions(unit(state, 'a0'))).toEqual(['defUp']);
      state = act(state, defend).state;
    }
    expect(conditions(unit(state, 'a0'))).toEqual([]);
  });
  it('can hold until the giver acts again, for the whole team', () => {
    const { state } = act(battle([fighter('Yaklet', { spd: 900 }), dummy(800)], [dummy(500)]), cast('huddle', 'a0'));
    const later = until(state, 'b0').state;
    expect(['a0', 'a1'].map((id) => conditions(unit(later, id)))).toEqual([['guarded'], ['guarded']]);
    const next = until(later, 'a0').state;
    expect(['a0', 'a1'].map((id) => conditions(unit(next, id)))).toEqual([[], []]);
  });
  it('end with the giver when it falls before acting again', () => {
    const { state } = act(battle([fighter('Yaklet', { spd: 900 }), dummy(800)], [dummy(500)]), cast('huddle', 'a0'));
    const later = until(state, 'b0').state;
    unit(later, 'a0').hp = 1;
    const { events, state: after } = act(later, attack('a0'));
    expect(only(events, 'faint')).toMatchObject([{ unit: 'a0' }]);
    expect(only(events, 'conditionEnd')).toMatchObject([{ unit: 'a1', id: 'guarded' }]);
    expect(conditions(unit(after, 'a1'))).toEqual([]);
  });
  it('change damage both ways', () => {
    const state = battle([dummy(900)], [dummy()]);
    const change = (id: Parameters<typeof condition>[0], holder: string) => {
      const copy = structuredClone(state);
      unit(copy, holder).conditions = [condition(id, 0.3)];
      return power(copy, 1) / power(state, 1);
    };
    expect(change('atkUp', 'a0')).toBeGreaterThan(1.2);
    expect(change('atkDown', 'a0')).toBeLessThan(0.8);
    expect(change('defUp', 'b0')).toBeLessThan(1);
    expect(change('defDown', 'b0')).toBeGreaterThan(1);
    expect(change('marked', 'b0')).toBeCloseTo(1.3);
    expect(change('guarded', 'b0')).toBeCloseTo(0.7);
  });
});

describe('pressure', () => {
  it('rises 12% a round from round 8', () => {
    const state = battle([dummy(900)], [dummy()]);
    const at = (round: number) => power({ ...state, round }, 1) / power(state, 1);
    expect([7, 8, 9, 15].map((round) => at(round).toFixed(2))).toEqual(['1.00', '1.12', '1.24', '1.96']);
    let now = state;
    const heard: number[] = [];
    while (now.round < 10) {
      const step = applyAction(now, activeUnit(now)!.side, defend);
      now = step.state;
      heard.push(...only(step.events, 'pressure').map(({ percent }) => percent));
    }
    expect(heard).toEqual([12, 24, 36]);
  });
});

describe('ranks', () => {
  it('make every ability of every line do more', () => {
    const state = battle([fighter(lastOf('cairnlet'), { spd: 900, skillRanks: { stoneStare: 5 } })], [dummy()]);
    expect(unit(act(state, cast('stoneStare', 'a0')).state, 'a0').barrier).toBe(Math.round(barrierFor(state, unit(state, 'a0')) * effectOf('cairnlet', 0, 'barrier').scale * 1.32));
  });
});
