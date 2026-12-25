import { describe, expect, it } from 'vitest';
import { SET_UP, setUpOf } from '../../src/content/set-up.js';
import type { BattleState } from '../../src/engine/types.js';
import { act, attack, battle, cast, condition, conditions, dummy, effectOf, fighter, hitsOn, only, unit } from './combat-kit.js';

const planOf = (...names: string[]) => setUpOf(names.map((name) => fighter(name)));
const labelOf = (state: BattleState) => state.bonuses[0].find((label) => label.startsWith(SET_UP.name));

describe('team bonuses', () => {
  const promised = (state: BattleState) => state.bonuses[0].reduce((all, label) => all * (1 + Number(/all stats \+(\d+)%/.exec(label)?.[1] ?? 0) / 100), 1);
  it.each([
    ['three young of three roles', ['Lampinch', 'Kitelet', 'Erminkle'], 1.08 * 1.14],
    ['three young, two of one role', ['Kitelet', 'Cinderkid', 'Erminkle'], 1.14],
    ['two young and one grown', ['Lampinch', 'Kitelet', 'Rimeregent'], 1.08],
  ])('give %s exactly what the label says', (_, names, share) => {
    const team = names.map((name) => fighter(name));
    const state = battle(team, [dummy()]);
    expect(promised(state)).toBeCloseTo(share, 5);
    team.forEach(({ stats }, i) => expect(unit(state, `a${i}`).maxHp).toBe(Math.round(stats.hp * share)));
  });
});

describe('Set Up', () => {
  it('counts the members that leave something for a teammate, or make use of it', () => {
    expect(planOf('Toadstork', 'Nudibaron', 'Apothecat')).toMatchObject({ chance: SET_UP.chance * 3, attack: SET_UP.attack });
    expect(planOf('Toadstork', 'Nudibaron', 'Halcyora')).toMatchObject({ chance: SET_UP.chance * 2, attack: 1 });
    expect(planOf('Toadstork', 'Nudibaron', 'Apothecat')!.cues).toContain('poison');
  });
  it('needs two creatures: nobody sets up for themself', () => {
    expect(planOf('Nudibaron')).toBeNull();
    expect(planOf('Halcyora', 'Bellowhale')).toBeNull();
  });
  it('is written on the screen of its owner, and strengthens attack only as a full team', () => {
    const [full, pair] = [['Toadstork', 'Nudibaron', 'Apothecat'], ['Toadstork', 'Nudibaron', 'Halcyora']].map((names) => battle(names.map((name) => fighter(name)), [dummy()]));
    expect(labelOf(full!)).toMatch(/^Set Up: attack \+8%, and each hit of the team has a 36% chance to leave .*poison.* for 2 turns$/);
    expect(labelOf(pair!)).toMatch(/^Set Up: each hit of the team has a 24% chance/);
    expect(unit(full!, 'a1').atk / unit(pair!, 'a1').atk).toBeCloseTo(SET_UP.attack, 1);
  });
  it('leaves its status about as often as it promises, for two turns at most', () => {
    const team = [dummy(900), fighter('Bogre', { spd: 3 }), fighter('Nudibaron', { spd: 2 })];
    const plan = setUpOf(team)!;
    let left = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const { state, events } = act(battle(team, [dummy()], { seed: seed * 31 }), attack());
      const [status, mark] = [only(events, 'status'), only(events, 'condition')];
      left += status.length + mark.length;
      if (status.length) expect(plan.cues).toContain(status[0]!.kind);
      expect(unit(state, 'b0').status?.turns ?? SET_UP.turns).toBe(SET_UP.turns);
    }
    expect(Math.abs(left / 400 - plan.chance)).toBeLessThan(0.07);
  });
  it('leaves nothing without a plan', () => {
    const state = battle([dummy(900)], [dummy()]);
    expect(state.setUps).toEqual([null, null]);
    for (let seed = 1; seed <= 60; seed++) expect(only(act({ ...state, rng: seed * 31 }, attack()).events, 'status')).toEqual([]);
  });
});

describe('links between kits', () => {
  it('teammates strike harder in a Pack Call when the target is Marked', () => {
    const call = (marked: boolean) => {
      const state = battle([fighter('Hollowulf', { spd: 900 }), dummy(5)], [dummy()]);
      unit(state, 'a1').atk = 900;
      if (marked) unit(state, 'b0').conditions = [condition('marked', 0)];
      return hitsOn(act(state, cast('packCall')).events, 'b0').filter(({ by }) => by === 'a1')[0]!.amount;
    };
    const { power, ifMarked } = effectOf('hollowulf', 0, 'assist');
    expect(call(true) / call(false)).toBeCloseTo(ifMarked / power, 1);
  });
  it('a hit that was made burning burns, once', () => {
    let { state } = act(battle([fighter('Kettlewren', { spd: 900 }), dummy(800)], [dummy(), dummy()]), cast('whistle', 'a1'));
    expect(unit(state, 'a1').next).toMatchObject({ burns: true });
    state = act(state, attack()).state;
    expect(unit(state, 'b0').status?.kind).toBe('burn');
    expect(unit(state, 'a1').next).toBeNull();
  });
  it('Glare Marks whoever hits the team', () => {
    const { state } = act(battle([fighter('Pharoclaw', { spd: 900 }), dummy(5)], [dummy(500)]), cast('brightShell', 'a0'));
    expect(conditions(unit(act(state, attack('a1')).state, 'b0'))).toContain('marked');
  });
  it('Aurora Fang is critical on a Marked target, and critical through all defence while a teammate draws the foes', () => {
    const fang = (change: (state: BattleState) => void, seed = 1) => {
      const state = battle([fighter('Borealynx', { spd: 900 }), dummy(5)], [dummy(1, { stats: { hp: 40_000, atk: 60, def: 400, spd: 1 } })], { seed: seed * 31 });
      unit(state, 'a0').atk = 900;
      change(state);
      return hitsOn(act(state, cast('auroraFang')).events, 'b0')[0]!;
    };
    const seeds = Array.from({ length: 30 }, (_, i) => i + 1);
    const mark = (state: BattleState) => { unit(state, 'b0').conditions = [condition('marked', 0.25)]; };
    expect(seeds.every((seed) => fang(mark, seed).crit)).toBe(true);
    expect(seeds.every((seed) => fang(() => undefined, seed).crit)).toBe(false);
    const draw = (state: BattleState) => { unit(state, 'a1').taunting = true; };
    expect(seeds.every((seed) => fang(draw, seed).crit)).toBe(true);
    const [drawn, plain] = [fang((state) => { draw(state); mark(state); }), fang(mark)];
    expect(drawn.crit).toBe(plain.crit);
    expect(drawn.amount / plain.amount).toBeCloseTo((900 + 400 * 0.7) / 900, 1);
  });
});
