import { describe, expect, it } from 'vitest';
import { TRAITS } from '../../src/content/traits.js';
import { optionsFor } from '../../src/engine/ai.js';
import { expectedDamage } from '../../src/engine/damage.js';
import { activeUnit } from '../../src/engine/rules.js';
import type { BattleState } from '../../src/engine/types.js';
import { FIRST_SWELL } from '../../src/engine/vitals.js';
import { act, attack, battle, cast, condition, conditions, defend, dummy, effectOf, fighter, firstOf, hitsOn, only, passRound, unit, until } from './combat-kit.js';

const power = (state: BattleState, value: number, more: object = {}) => expectedDamage(state, unit(state, 'a0'), unit(state, 'b0'), { element: 'gale', power: value, ...more });

describe('cover', () => {
  const covered = () => act(battle([fighter('Brinepup', { spd: 900 }), dummy(800)], [dummy(500), dummy(1)]), cast('shieldOath', 'a1')).state;
  it('takes the hits aimed at a teammate until its next turn', () => {
    const { state } = until(covered(), 'b0');
    const { events } = act(state, attack('a1'));
    expect(hitsOn(events, 'a1')).toEqual([]);
    expect(hitsOn(events, 'a0')).toHaveLength(1);
    const later = until(passRound(state).state, 'b0').state;
    expect(hitsOn(act(later, attack('a1')).events, 'a1')).toHaveLength(1);
  });
  it('ends when the one in front is Broken', () => {
    const { state } = until(covered(), 'b0');
    unit(state, 'a0').broken = true;
    expect(hitsOn(act(state, attack('a1')).events, 'a1')).toHaveLength(1);
  });
});

describe('slipping', () => {
  it('stores a critical hit for the duelist, once', () => {
    let slips = 0;
    for (let seed = 1; seed <= 40; seed++) {
      let { state } = act(battle([fighter('Buccanotter', { spd: 900 })], [dummy()], { seed: seed * 13 }), cast('feint', 'a0'));
      const answer = act(state, attack('a0'));
      if (!only(answer.events, 'miss').length) continue;
      slips += 1;
      state = answer.state;
      expect(only(answer.events, 'momentum').find(({ side }) => side === 0)!.value).toBe(FIRST_SWELL + TRAITS.buccanotter.rules.slipGives!);
      expect(unit(state, 'a0').next?.crit).toBe(true);
      const strike = act(state, attack());
      expect(hitsOn(strike.events, 'b0')[0]).toMatchObject({ crit: true });
      expect(unit(strike.state, 'a0').next).toBeNull();
    }
    expect(slips).toBeGreaterThan(10);
    expect(slips).toBeLessThan(30);
  });
  it('is worth more to a bot whose slips give Momentum', () => {
    const worth = (masked: boolean) => {
      const state = battle([fighter('Buccanotter', { spd: 900 })], [dummy()]);
      Object.assign(unit(state, 'a0'), { masked });
      return optionsFor(state, unit(state, 'a0'), 'elite').find(({ action }) => action.type === 'skill' && action.skillId === 'feint')!.score;
    };
    expect(worth(false)).toBeGreaterThan(worth(true));
  });
  it('takes everything else of the action with it', () => {
    for (let seed = 1; seed < 40; seed++) {
      const state = battle([fighter('Bogre', { spd: 900 })], [dummy()], { seed });
      unit(state, 'b0').conditions = [condition('evasion', 0.5, 2, 'b0')];
      const { events } = act(state, cast('bogGrip'));
      expect(only(events, 'condition').length > 0).toBe(!only(events, 'miss').length);
    }
  });
  it('fails against the hunter that Marked it', () => {
    const state = act(battle([fighter('Borealynx', { spd: 900 })], [dummy()]), cast('stalk')).state;
    unit(state, 'b0').conditions.push(condition('evasion', 0.75, 5, 'b0'));
    for (let seed = 1; seed < 30; seed++) expect(only(act({ ...until(state, 'a0').state, rng: seed * 77 }, attack()).events, 'miss')).toEqual([]);
  });
});

describe('hits with a twist', () => {
  it('lands two more strikes when faster', () => {
    const strikes = (spd: number) => hitsOn(act(until(battle([fighter('Buccanotter', { spd })], [dummy(500)]), 'a0').state, cast('boardingAction')).events, 'b0').length;
    expect([strikes(900), strikes(100)]).toEqual([4, 2]);
  });
  it('costs its own HP, but never the last point', () => {
    const state = battle([fighter('Shortfuse', { spd: 900 })], [dummy()]);
    expect(hitsOn(act(state, cast('burnTheCandle')).events, 'a0')).toMatchObject([{ source: 'recoil', amount: 4000 * effectOf('shortfuse', 2, 'recoil').share }]);
    unit(state, 'a0').hp = 50;
    expect(unit(act(state, cast('burnTheCandle')).state, 'a0').hp).toBe(1);
  });
  it('ignores a barrier with a needle, not with a fist', () => {
    const state = battle([fighter('Stoatiletto', { spd: 900 })], [dummy()]);
    Object.assign(unit(state, 'b0'), { barrier: 5000, barrierRound: 9 });
    expect(hitsOn(act(state, cast('coldStiletto')).events, 'b0')[0]!.absorbed).toBe(0);
    const plain = hitsOn(act(state, attack()).events, 'b0')[0]!;
    expect(plain.absorbed).toBe(plain.amount);
  });
  it('uses defence instead of attack', () => {
    const state = battle([fighter('Briarmour')], [dummy()]);
    const usual = power(state, 1, { uses: 'def' });
    unit(state, 'a0').atk *= 3;
    expect(power(state, 1, { uses: 'def' })).toBe(usual);
    unit(state, 'a0').def *= 3;
    expect(power(state, 1, { uses: 'def' })).toBeGreaterThan(usual * 3);
  });
  it('splashes half to the other foes', () => {
    const { events } = act(battle([fighter(firstOf('hopfuse'), { spd: 900 })], [dummy(3), dummy(2), dummy(1)]), cast('chainSpark'));
    const [main] = hitsOn(events, 'b0');
    for (const id of ['b1', 'b2']) expect(hitsOn(events, id)).toMatchObject([{ source: 'splash', amount: Math.round(main!.amount * 0.5) }]);
  });
  it('adds its own barrier to the damage and loses it', () => {
    const state = battle([fighter('Wreckluse', { spd: 900 })], [dummy()]);
    const [bare] = hitsOn(act(state, cast('shipbreaker')).events, 'b0');
    Object.assign(unit(state, 'a0'), { barrier: 700, barrierRound: 9 });
    const full = act(state, cast('shipbreaker'));
    expect(hitsOn(full.events, 'b0')[0]!.amount).toBeGreaterThan(bare!.amount + 600);
    expect(unit(full.state, 'a0').barrier).toBe(0);
  });
  it('calls every teammate along, and their stored hits stay', () => {
    const state = battle([fighter('Hollowulf', { spd: 900 }), dummy(3), dummy(2)], [dummy()]);
    unit(state, 'a1').next = { power: 1, crit: true, guard: 0, hits: 0 };
    unit(state, 'a2').status = { kind: 'sleep', turns: 2 };
    const { events, state: after } = act(state, cast('packCall'));
    expect(hitsOn(events, 'b0').map(({ source, by }) => [source, by])).toEqual([['hit', 'a0'], ['assist', 'a1']]);
    expect(unit(after, 'a1').next).toMatchObject({ power: 1, crit: true });
  });
  it('grows with each poisoned foe', () => {
    const state = battle([fighter('Toadstork', { spd: 900 })], [dummy(3), dummy(2), dummy(1)]);
    const usual = power(state, 1.3, { perFoe: { status: 'poison', by: 0.25 } });
    for (const id of ['b1', 'b2']) unit(state, id).status = { kind: 'poison', turns: 3 };
    expect(power(state, 1.3, { perFoe: { status: 'poison', by: 0.25 } }) / usual).toBeCloseTo(1.5);
  });
});

describe('the next hit', () => {
  it('is spent by one hit', () => {
    let { state } = act(battle([fighter('Bellowhale', { spd: 900 })], [dummy()]), cast('deepBreath', 'a0'));
    state = until(state, 'a0').state;
    expect(power(state, 1) / power({ ...state, units: state.units.map((each) => ({ ...each, next: null })) }, 1)).toBeCloseTo(2);
    expect(unit(act(state, attack()).state, 'a0').next).toBeNull();
  });
  it('lands three more times after Focus', () => {
    const { state } = act(battle([fighter('Prismantis', { spd: 900 })], [dummy()]), cast('focus', 'a0'));
    expect(hitsOn(act(until(state, 'a0').state, cast('rainbowJab')).events, 'b0')).toHaveLength(7);
  });
  it('can be given to a teammate', () => {
    const { state } = act(battle([fighter('Kettlewren', { spd: 900 }), dummy(5)], [dummy()]), cast('whistle', 'a1'));
    expect(activeUnit(state)!.id).toBe('a1');
    const { power: gift } = effectOf('kettlewren', 0, 'ready');
    expect(unit(state, 'a1').next!.power).toBeCloseTo(gift!);
    expect(unit(state, 'a0').next).toBeNull();
  });
  it('is lost when its owner is Broken', () => {
    const state = battle([dummy(900, { elements: ['tide'] })], [fighter('Slagbuck')]);
    Object.assign(unit(state, 'b0'), { guard: 1, next: { power: 1, crit: false, guard: 0, hits: 0 } });
    const { events } = act(state, attack());
    expect(only(events, 'break')).toMatchObject([{ unit: 'b0', by: 'a0' }]);
    expect(unit(act(state, attack()).state, 'b0').next).toBeNull();
  });
});

describe('hiding and luring', () => {
  const hidden = (friends = 1) => act(battle([fighter('Stoatiletto', { spd: 900 }), ...Array.from({ length: friends }, () => dummy(800))], [dummy(500)]), cast('snowblind', 'a0')).state;
  it('cannot be aimed at while a teammate stands', () => {
    const { state } = until(hidden(), 'b0');
    expect(() => act(state, attack('a0'))).toThrow(/hiding/);
    expect(() => act(state, attack('a1'))).not.toThrow();
    expect(() => act(until(hidden(0), 'b0').state, attack('a0'))).not.toThrow();
    expect(() => act(until(passRound(state).state, 'b0').state, attack('a0'))).not.toThrow();
  });
  it('does not save anyone from an area hit', () => {
    const state = act(battle([fighter('Stoatiletto', { spd: 900 }), dummy(800)], [fighter('Blazehart', { spd: 500 })]), cast('snowblind', 'a0')).state;
    expect(hitsOn(act(until(state, 'b0').state, cast('wildfireRun', 'b0')).events, 'a0')).toHaveLength(1);
  });
  it('a lured foe can only strike the one who pulled it, for one turn', () => {
    const { state } = act(battle([fighter('Coilossus', { spd: 900 }), dummy(800)], [dummy(500)]), cast('magnetFist'));
    const theirs = until(state, 'b0').state;
    expect(() => act(theirs, attack('a1'))).toThrow(/look away/);
    const after = act(theirs, attack('a0')).state;
    expect(() => act(until(after, 'b0').state, attack('a1'))).not.toThrow();
  });
  it('forces attacks into any taunting unit but no other', () => {
    let state = battle([dummy()], [fighter('Cairnlet', { spd: 900 }), fighter('Dolmenace', { spd: 800 }), dummy(700)]);
    state = act(state, cast('stoneStare', 'b0')).state;
    state = act(state, cast('stoneStare', 'b1')).state;
    state = act(state, defend).state;
    for (const id of ['b0', 'b1']) expect(() => act(state, attack(id))).not.toThrow();
    expect(() => act(state, attack('b2'))).toThrow(/taunting/);
  });
});

describe('answers', () => {
  it('returns a share of each hit, and slows whoever struck a grown shell', () => {
    for (const [species, slows] of [['Brinepup', false], ['Maelshield', true]] as const) {
      const state = act(battle([fighter(species, { spd: 900 })], [dummy()]), cast('shellParry', 'a0')).state;
      const { events, state: after } = act(state, attack('a0'));
      const [mine] = hitsOn(events, 'a0');
      expect(hitsOn(events, 'b0')).toMatchObject([{ source: 'thorns', by: 'a0', amount: Math.round(mine!.amount * 0.35) }]);
      expect(conditions(unit(after, 'b0')).includes('spdDown')).toBe(slows);
    }
  });
  it('a parry covers the teammates too', () => {
    const state = act(battle([fighter('Maelshield', { spd: 900 }), dummy(1)], [dummy()]), cast('shellParry', 'a0')).state;
    expect(hitsOn(act(state, attack('a1')).events, 'b0')).toMatchObject([{ source: 'thorns', by: 'a1' }]);
  });
  it('a mirror throws back all of one hit, then it is gone', () => {
    const state = act(battle([fighter('Amethowl', { spd: 900 })], [dummy()]), cast('geodeGift', 'a0')).state;
    const { events, state: after } = act(state, attack('a0'));
    expect(hitsOn(events, 'b0')).toMatchObject([{ source: 'thorns', amount: hitsOn(events, 'a0')[0]!.amount }]);
    expect(conditions(unit(after, 'a0'))).toEqual([]);
  });
  it('strikes back once for each action, however many hits it had', () => {
    const state = act(battle([fighter('Wreckluse', { spd: 900 })], [fighter('Prismantis', { spd: 2 })]), cast('falseHarbour', 'a0')).state;
    const { events } = act(state, cast('rainbowJab', 'a0'));
    expect(hitsOn(events, 'a0').length).toBe(4);
    expect(hitsOn(events, 'b0')).toMatchObject([{ source: 'counter', by: 'a0' }]);
  });
  it.each([['Anglurk', 'bait', 'lurelet'], ['Wreckluse', 'falseHarbour', 'wreckluse']] as const)('%s strikes back and keeps its harder hit for its own turn', (species, id, kit) => {
    const struck = act(act(battle([fighter(species, { spd: 900 })], [dummy()]), cast(id, 'a0')).state, attack('a0'));
    expect(hitsOn(struck.events, 'b0')).toMatchObject([{ source: 'counter', by: 'a0' }]);
    expect(unit(struck.state, 'a0').next?.power).toBeCloseTo(effectOf(kit, 0, 'ready').power!);
    expect(unit(act(until(struck.state, 'a0').state, attack()).state, 'a0').next).toBeNull();
  });
});

describe('barriers and boons change hands', () => {
  const rich = (name: string) => {
    const state = battle([fighter(name, { spd: 900 })], [dummy()]);
    Object.assign(unit(state, 'b0'), { barrier: 500, barrierRound: 9, conditions: [condition('atkUp', 0.3, 3, 'b0')] });
    unit(state, 'a0').hp = 1000;
    return state;
  };
  it.each([['Coilossus', 'magnetFist', { barrier: 500, hp: 1000 }], ['Bogre', 'gulp', { barrier: 0, hp: 1500 }]] as const)('%s takes the barrier', (name, id, mine) => {
    const { state } = act(rich(name), cast(id));
    expect(unit(state, 'b0').barrier).toBe(0);
    expect(unit(state, 'a0')).toMatchObject(mine);
  });
  it('takes over one helpful effect', () => {
    for (const [name, id] of [['Strandelope', 'mirrorRun'], ['Anglurk', 'falseLight']] as const) {
      const { state } = act(rich(name), cast(id));
      expect([conditions(unit(state, 'a0')), conditions(unit(state, 'b0'))]).toEqual([['atkUp'], []]);
    }
    expect(conditions(unit(act(rich('Lurelet'), cast('falseLight')).state, 'a0'))).toEqual([]);
  });
  it('washes barrier and boon away with a Coil', () => {
    const { state } = act(rich('Brinepup'), cast('riptideCoil'));
    expect(unit(state, 'b0')).toMatchObject({ barrier: 0, conditions: [] });
  });
});
