import { describe, expect, it } from 'vitest';
import { explain } from '../../src/content/facts.js';
import type { KitId } from '../../src/content/roster.js';
import type { SkillEffect } from '../../src/content/effects.js';
import { ultimateOf } from '../../src/content/skills.js';
import { speciesNamed } from '../../src/content/species.js';
import { judge } from '../../src/engine/effects/index.js';
import { Foresight } from '../../src/engine/foresight.js';
import { activeUnit, stockOf } from '../../src/engine/rules.js';
import type { BattleState, UnitSetup } from '../../src/engine/types.js';
import { FIRST_SWELL, MOMENTUM } from '../../src/engine/vitals.js';
import { act, attack, average, battle, cast, condition, conditions, defend, dummy, fighter, hitsOn, lastOf, only, passRound, say, slotOf, ultimateEffect, unit, unleash, until } from './combat-kit.js';

const SEEDS = Array.from({ length: 40 }, (_, i) => i * 7919 + 1);
// The caster first, with a full bar
function scene(kit: KitId, mates: UnitSetup[] = [], foes: UnitSetup[] = [dummy(3), dummy(2), dummy(1)], terms: Parameters<typeof battle>[2] = {}): BattleState {
  const state = battle([fighter(lastOf(kit), { spd: 900 }), ...mates], foes, terms);
  state.momentum[0] = 100;
  return state;
}
// Fallen in a round before this one
const fell = (state: BattleState, ...ids: string[]) => {
  for (const id of ids) Object.assign(unit(state, id), { hp: 0, fainted: true, conditions: [], status: null, barrier: 0 });
  state.order = state.order.filter((id) => !ids.includes(id));
  return state;
};
const again = (state: BattleState, seed: number): BattleState => ({ ...structuredClone(state), rng: seed });

describe('a volley', () => {
  const shots = (events: Parameters<typeof only>[0]) => only(events, 'damage').filter(({ by, source }) => by === 'a0' && source === 'hit');
  const { shots: count, power, critBonus } = ultimateEffect('buccanotter', 'volley');
  it('fires every shot, the first at the target and the rest at anybody', () => {
    const struck = new Set<string>();
    for (const seed of SEEDS) {
      const hits = shots(act(again(scene('buccanotter'), seed), unleash('b1')).events);
      expect(hits).toHaveLength(count);
      expect(hits[0]!.unit).toBe('b1');
      for (const { unit: id } of hits.slice(1)) struck.add(id);
    }
    expect(struck).toEqual(new Set(['b0', 'b1', 'b2']));
  });
  it('starts at random when it has no target', () => {
    const first = new Set(SEEDS.map((seed) => shots(act(again(scene('vanegloria'), seed), unleash('a0')).events)[0]!.unit));
    expect(first).toEqual(new Set(['b0', 'b1', 'b2']));
  });
  it('never finds somebody who hides, unless everybody does', () => {
    const state = scene('buccanotter');
    unit(state, 'b2').hidden = true;
    for (const seed of SEEDS) expect(hitsOn(act(again(state, seed), unleash('b0')).events, 'b2')).toEqual([]);
    for (const id of ['b0', 'b1']) unit(state, id).hidden = true;
    expect(shots(act(state, unleash('b0')).events)).toHaveLength(count);
  });
  it('ends early when nobody is left, and shoots nobody twice who fell', () => {
    const state = scene('buccanotter');
    for (const id of ['b0', 'b1', 'b2']) unit(state, id).hp = 1;
    const { state: after, events } = act(state, unleash('b0'));
    expect(after.winner).toBe(0);
    expect(shots(events).map(({ unit: id }) => id).sort()).toEqual(['b0', 'b1', 'b2']);
  });
  it('has the first shot carry the certain critical hit and the extra Guard, and spends both', () => {
    const state = scene('buccanotter', [], [dummy(1)]);
    unit(state, 'a0').next = { power: 0, crit: true, guard: 1, hits: 0 };
    let late = 0;
    for (const seed of SEEDS) {
      const { state: after, events } = act(again(state, seed), unleash());
      const hits = shots(events);
      expect(hits[0]!.crit).toBe(true);
      late += hits.slice(1).filter(({ crit }) => crit).length;
      expect(only(events, 'guard')).toHaveLength(1);
      expect(unit(after, 'a0').next).toBeNull();
    }
    const share = late / (SEEDS.length * (count - 1));
    expect(Math.abs(share - (0.08 + critBonus!))).toBeLessThan(0.1);
  });
  it('is worth to the AI what it really does', () => {
    const state = scene('buccanotter');
    const user = unit(state, 'a0');
    const { damage } = judge({ state, user, target: unit(state, 'b0'), element: 'tide', boost: 1, sight: new Foresight(state, user, true), skilled: true }, ultimateOf({ kit: 'buccanotter' }).effects);
    const real = average(Array.from({ length: 200 }, (_, seed) => shots(act(again(state, seed * 7919), unleash()).events).reduce((sum, { amount }) => sum + amount, 0)));
    expect(Math.abs(real / damage - 1)).toBeLessThan(0.05);
    expect(power * count).toBeGreaterThan(3);
  });
  it('is answered once by each foe who counters, however many shots it took', () => {
    const state = scene('buccanotter', [], [dummy(2), dummy(1)]);
    for (const id of ['b0', 'b1']) unit(state, id).conditions = [condition('counter', 0.7, 2, id)];
    for (const seed of SEEDS.slice(0, 10)) {
      const { events } = act(again(state, seed), unleash());
      const struck = new Set(shots(events).map(({ unit: id }) => id));
      expect(only(events, 'damage').filter(({ source }) => source === 'counter').map(({ by }) => by).sort()).toEqual([...struck].sort());
    }
  });
});

describe('an encore', () => {
  const { share } = ultimateEffect('nyamelody', 'encore');
  const singer = (mates: UnitSetup[], foes?: UnitSetup[]) => scene('nyamelody', mates, foes);
  const brand = slotOf(speciesNamed('Slagbuck'), 1).id;
  const partner = (over: Partial<UnitSetup> & { spd?: number } = {}) => fighter('Slagbuck', { spd: 800, ...over });
  const dealt = (state: BattleState, move: Parameters<typeof act>[1]) => average(SEEDS.map((seed) => hitsOn(act(again(state, seed), move).events, 'b0').reduce((sum, { amount }) => sum + amount, 0)));
  it('has a teammate repeat its last skill, weaker', () => {
    const state = singer([partner()], [dummy(1)]);
    unit(state, 'a1').lastSkill = brand;
    const { events } = act(state, unleash('a0'));
    expect(only(events, 'move').slice(0, 2)).toMatchObject([{ unit: 'a0', style: 'ultimate' }, { unit: 'a1', id: brand, target: 'b0' }]);
    const usual = dealt(battle([partner({ spd: 900 })], [dummy(1)]), cast(brand));
    expect(dealt(state, unleash('a0')) / usual).toBeCloseTo(share, 1);
  });
  it('keeps the rank of that skill', () => {
    const at = (rank: number) => {
      const state = singer([partner({ skillRanks: { [brand]: rank } })], [dummy(1)]);
      unit(state, 'a1').lastSkill = brand;
      return dealt(state, unleash('a0'));
    };
    // Rank 5 also cuts through defence
    expect(at(4) / at(1)).toBeCloseTo(1.24, 1);
    expect(at(5)).toBeGreaterThan(at(4) * 1.1);
  });
  it('costs the teammate neither its turn nor its cooldown', () => {
    const state = singer([partner()], [dummy(1)]);
    unit(state, 'a1').lastSkill = brand;
    const { state: after } = act(state, unleash('a0'));
    expect(activeUnit(after)!.id).toBe('a1');
    expect(unit(after, 'a1').skills.every(({ cooldown }) => cooldown === 0)).toBe(true);
    expect(() => act(after, cast(brand))).not.toThrow();
  });
  it('skips whoever is asleep, Broken, Muffled, tipped over, down, or has not used a skill yet', () => {
    const state = singer([partner(), partner({ spd: 700 })]);
    const movers = (each: BattleState) => only(act(each, unleash('a0')).events, 'move').filter(({ id }) => id === brand).map(({ unit: id }) => id);
    expect(movers(state)).toEqual([]);
    unit(state, 'a1').lastSkill = unit(state, 'a2').lastSkill = brand;
    expect(movers(state)).toEqual(['a1', 'a2']);
    for (const over of [{ status: { kind: 'sleep' as const, turns: 2 } }, { broken: true, guard: 0 }, { hp: 0, fainted: true }, { conditions: [condition('muffled', 0)] }, { conditions: [condition('tipped', 0)] }]) {
      const some = structuredClone(state);
      Object.assign(unit(some, 'a1'), over);
      expect(movers(some)).toEqual(['a2']);
    }
  });
  it('aims at the weakest foe that may be aimed at, and helps the weakest teammate', () => {
    const state = singer([partner(), fighter('Thimbloom', { spd: 700 })]);
    unit(state, 'a1').lastSkill = brand;
    unit(state, 'b2').hp = 900;
    const target = (each: BattleState) => only(act(each, unleash('a0')).events, 'move').find(({ id }) => id === brand)!.target;
    expect(target(state)).toBe('b2');
    unit(state, 'b1').taunting = true;
    expect(target(state)).toBe('b1');
    const kind = slotOf(lastOf('halcyora'), 0);
    const healers = scene('nyamelody', [fighter('Halcyora', { spd: 800 }), dummy(700)]);
    unit(healers, 'a1').lastSkill = kind.id;
    unit(healers, 'a2').hp = 500;
    expect(only(act(healers, unleash('a0')).events, 'move')[1]).toMatchObject({ id: kind.id, target: 'a2' });
  });
});

describe('a revival', () => {
  const { share, otherwise } = ultimateEffect('mopewing', 'revive');
  it('stands a fallen teammate up, whole but hurt', () => {
    const state = fell(scene('mopewing', [dummy(800)]), 'a1');
    Object.assign(unit(state, 'a1'), { guard: 0, broken: true });
    const { state: after, events } = act(state, unleash('a0'));
    const hp = Math.round(4000 * share);
    expect(only(events, 'revive')).toEqual([{ t: 'revive', unit: 'a1', hp, by: 'a0' }]);
    expect(unit(after, 'a1')).toMatchObject({ hp, fainted: false, broken: false, guard: 3, status: null, conditions: [], anchored: true });
  });
  it('gives it a turn in the next round, and nobody can take it down before that', () => {
    const state = fell(scene('mopewing', [dummy(800)], [dummy(5, { stats: { hp: 4000, atk: 90_000, def: 100, spd: 5 } })]), 'a1');
    const back = act(state, unleash('a0')).state;
    expect(back.order).not.toContain('a1');
    const struck = act(back, attack('a1')).state;
    expect(unit(struck, 'a1')).toMatchObject({ hp: 1, fainted: false });
    expect(struck.order).toContain('a1');
    const own = until(struck, 'a1').state;
    expect(unit(own, 'a1').anchored).toBe(false);
    expect(unit(act(until(act(own, defend).state, 'b0').state, attack('a1')).state, 'a1').fainted).toBe(true);
  });
  it('calls the strongest of two', () => {
    for (const [young, old] of [['a1', 'a2'], ['a2', 'a1']] as const) {
      const state = fell(scene('mopewing', [dummy(800), dummy(700)]), 'a1', 'a2');
      unit(state, old).level = unit(state, young).level + 5;
      expect(only(act(state, unleash('a0')).events, 'revive').map(({ unit: id }) => id)).toEqual([old]);
    }
  });
  it('does the other thing when nobody fell', () => {
    const { state, events } = act(scene('mopewing', [dummy(800)]), unleash('a0'));
    expect(only(events, 'revive')).toEqual([]);
    const boon = otherwise.find((effect): effect is Extract<SkillEffect, { kind: 'condition' }> => effect.kind === 'condition')!;
    for (const id of ['a0', 'a1']) expect(unit(state, id).conditions).toMatchObject([{ id: boon.id, amount: boon.amount }]);
  });
  it('is no way to win twice: a second fall counts like the first', () => {
    const state = fell(scene('mopewing', [dummy(800)], [dummy(5)]), 'a1');
    const own = until(act(state, unleash('a0')).state, 'a1').state;
    const later = until(act(own, defend).state, 'b0').state;
    Object.assign(unit(later, 'a1'), { hp: 1, barrier: 0 });
    const before = later.momentum[0];
    const { events, state: after } = act(later, attack('a1'));
    expect(only(events, 'faint')).toMatchObject([{ unit: 'a1' }]);
    expect(after.momentum[0]).toBeGreaterThanOrEqual(Math.min(100, before + MOMENTUM.allyLost));
  });
});

describe('a feast', () => {
  const { perHeld } = ultimateEffect('nyaminyut', 'hit');
  function table(boons: number, burdens: number) {
    const state = scene('nyaminyut', [dummy(800), dummy(700)]);
    for (const id of ['b0', 'b1', 'b2'].slice(0, boons)) unit(state, id).conditions = [condition('thorns', 0, 3, id), condition('atkUp', 0.3, 3, id)];
    for (const id of ['a1', 'a2'].slice(0, burdens)) unit(state, id).conditions = [condition('defDown', 0.3, 3, 'b0')];
    return state;
  }
  it('takes one buff of every foe and all that is bad on the team', () => {
    const state = table(3, 1);
    unit(state, 'a2').status = { kind: 'burn', turns: 3 };
    unit(state, 'a2').conditions = [condition('spdDown', 0.3, 3, 'b0'), condition('spdUp', 0.3, 3, 'a2'), { ...condition('braced', 0.35, 1, 'a2') }];
    const { state: after, events } = act(state, unleash('a0'));
    for (const id of ['b0', 'b1', 'b2']) expect(conditions(unit(after, id))).not.toContain('thorns');
    expect(only(events, 'conditionEnd').filter(({ unit: id }) => id.startsWith('b')).map(({ id }) => id)).toEqual(['thorns', 'thorns', 'thorns']);
    expect(unit(after, 'a2').status).toBeNull();
    expect(conditions(unit(after, 'a1'))).not.toContain('defDown');
    expect(conditions(unit(after, 'a2'))).toEqual(expect.arrayContaining(['braced', 'spdUp']));
    expect(conditions(unit(after, 'a2'))).not.toContain('spdDown');
  });
  it('makes the hit that follows harder for each thing swallowed, and lets all of it out', () => {
    const dealt = (state: BattleState) => average(SEEDS.map((seed) => hitsOn(act(again(state, seed), unleash('a0')).events, 'b2').filter(({ source }) => source === 'hit')[0]!.amount));
    const none = dealt(table(0, 0));
    expect(dealt(table(2, 0)) / none).toBeCloseTo(1 + 2 * perHeld!, 1);
    expect(dealt(table(2, 2)) / none).toBeCloseTo(1 + 4 * perHeld!, 1);
    expect(stockOf(unit(act(table(2, 2), unleash('a0')).state, 'a0'), 'echoes')).toBe(0);
  });
  it('finds nothing on a clean field, and still hits', () => {
    const { events } = act(table(0, 0), unleash('a0'));
    expect(only(events, 'condition').filter(({ id }) => id === 'echoes')).toEqual([]);
    expect(only(events, 'damage').length).toBeGreaterThanOrEqual(3);
  });
});

describe('ripening', () => {
  const tick = Math.round(4000 * 0.08);
  const ripened = (events: Parameters<typeof only>[0]) => only(events, 'damage').filter(({ source }) => source === 'reaction').map(({ unit: id, amount }) => [id, amount]);
  // A teammate is up next, so no foe begins a turn yet
  function field() {
    const state = scene('sporrow', [dummy(800)]);
    unit(state, 'b0').status = { kind: 'poison', turns: 3 };
    unit(state, 'b1').status = { kind: 'poison', turns: 1 };
    unit(state, 'b2').status = { kind: 'burn', turns: 3 };
    return state;
  }
  it('does two turns of poison at once, and takes them off the clock', () => {
    const { state, events } = act(field(), unleash('a0'));
    expect(ripened(events)).toEqual([['b0', tick * 2], ['b1', tick]]);
    expect(only(events, 'cured')).toMatchObject([{ unit: 'b1', kind: 'poison' }]);
    expect(unit(state, 'b0').status).toMatchObject({ kind: 'poison', turns: 1 });
    expect(unit(state, 'b2').hp).toBeGreaterThan(4000 - tick);
  });
  it('goes through barriers, and can fell', () => {
    const state = field();
    Object.assign(unit(state, 'b0'), { hp: tick, barrier: 5000, barrierRound: 9 });
    const { events } = act(state, unleash('a0'));
    expect(only(events, 'damage').find(({ source }) => source === 'reaction')).toMatchObject({ absorbed: 0, hp: 0 });
    expect(only(events, 'faint')).toMatchObject([{ unit: 'b0', by: 'a0' }]);
  });
  it('reaches the poison it brought itself', () => {
    const { events } = act(scene('sporrow'), unleash('a0'));
    expect(ripened(events)).toEqual(['b0', 'b1', 'b2'].map((id) => [id, tick * 2]));
  });
  it('does no less than its texts promise', () => {
    const { description, effects } = ultimateOf({ kit: 'sporrow' });
    const promised = [description, ...explain(effects).map(({ text }) => text)].filter((text) => /everything the poison still had to do|^All poison/.test(text));
    const left = unit(act(field(), unleash('a0')).state, 'b0').status?.turns ?? 0;
    expect(left ? promised : []).toEqual([]);
  });
});

describe('one more turn', () => {
  const hunt = (foe: UnitSetup, hp: number) => {
    const state = scene('borealynx', [dummy(800)], [foe, dummy(1)]);
    unit(state, 'b0').hp = hp;
    return act(state, unleash());
  };
  it('comes when the target falls, once', () => {
    const { state, events } = hunt(dummy(2), 1);
    expect(only(events, 'effect')).toContainEqual({ t: 'effect', unit: 'a0', name: 'extraTurn' });
    expect(activeUnit(state)!.id).toBe('a0');
    expect(activeUnit(act(state, defend).state)!.id).toBe('a1');
  });
  it('does not come when the target stands', () => {
    const { state, events } = hunt(dummy(2), 4000);
    expect(only(events, 'effect').some(({ name }) => name === 'extraTurn')).toBe(false);
    expect(activeUnit(state)!.id).toBe('a1');
  });
  it('does not come when the target holds on, or only tips over', () => {
    const held = scene('borealynx', [dummy(800)], [dummy(2), dummy(1)]);
    Object.assign(unit(held, 'b0'), { hp: 1, anchored: true });
    expect(activeUnit(act(held, unleash()).state)!.id).toBe('a1');
    const { state, events } = hunt(fighter('TBoy', { spd: 2 }), 1);
    expect(only(events, 'tip')).toMatchObject([{ unit: 'b0', up: false }]);
    expect(only(events, 'faint')).toEqual([]);
    expect(activeUnit(state)!.id).toBe('a1');
  });
  it('gives way to the end of the battle', () => {
    const state = scene('borealynx', [], [dummy(1)]);
    unit(state, 'b0').hp = 1;
    expect(act(state, unleash()).state.winner).toBe(0);
  });
});

describe('an anchor', () => {
  const heavy = dummy(5, { stats: { hp: 40_000, atk: 90_000, def: 100, spd: 5 } });
  it('holds the whole team above nothing until each has had a turn', () => {
    const held = act(scene('tboy', [dummy(3)], [heavy]), unleash()).state;
    expect(held.units.map(({ anchored }) => anchored)).toEqual([true, true, false]);
    const struck = act(held, attack('a1'));
    expect(unit(struck.state, 'a1')).toMatchObject({ hp: 1, fainted: false });
    expect(only(struck.events, 'effect')).toContainEqual({ t: 'effect', unit: 'a1', name: 'endured' });
    // Its own turn has begun, the other one still waits
    expect(struck.state.units.map(({ anchored }) => anchored)).toEqual([true, false, false]);
    const later = until(act(struck.state, defend).state, 'b0').state;
    unit(later, 'a1').barrier = 0;
    expect(only(act(later, attack('a1')).events, 'faint')).toMatchObject([{ unit: 'a1' }]);
  });
  it('holds through poison and does not keep the health up', () => {
    const state = scene('tboy', [dummy(800)], [heavy]);
    Object.assign(unit(state, 'a1'), { hp: 100, status: { kind: 'poison', turns: 3 } });
    expect(unit(until(act(state, unleash()).state, 'a1').state, 'a1')).toMatchObject({ hp: 1, anchored: false });
  });
  it('is told to the player', () => {
    expect(only(act(scene('tboy', [dummy(800)]), unleash()).events, 'effect').filter(({ name }) => name === 'anchor').map(({ unit: id }) => id)).toEqual(['a0', 'a1']);
  });
});

describe('a chip', () => {
  const bell = (foe: UnitSetup = dummy(1)) => battle([dummy(900)], [foe, dummy(2)], { commands: [['toll'], null] });
  it('takes Guard and nothing else', () => {
    const { state, events } = act(bell(), say('toll', 'b0'));
    expect(unit(state, 'b0')).toMatchObject({ guard: 2, hp: 4000 });
    expect(only(events, 'damage')).toEqual([]);
  });
  it('breaks whoever has no more, for its Momentum', () => {
    const state = bell();
    unit(state, 'b0').guard = 1;
    const { state: after, events } = act(state, say('toll', 'b0'));
    expect(only(events, 'break')).toEqual([{ t: 'break', unit: 'b0', by: 'a0' }]);
    expect(after.momentum[0]).toBe(FIRST_SWELL + MOMENTUM.break);
    expect(only(passRound(after).events, 'skip')).toContainEqual({ t: 'skip', unit: 'b0', reason: 'broken' });
  });
  it('slides off a roll', () => {
    const state = bell(fighter('Tumbleslate', { spd: 1 }));
    unit(state, 'b0').conditions = [condition('rolling', 0.5, 0, 'b0')];
    expect(unit(act(state, say('toll', 'b0')).state, 'b0').guard).toBe(unit(state, 'b0').guard);
  });
});

describe('a muster', () => {
  const crew = () => battle([dummy(900), dummy(800), dummy(700)], [dummy(2), dummy(1)], { commands: [['allHands'], null], ahead: { resolve: 3 } });
  const strikers = (state: BattleState) => hitsOn(act(state, say('allHands', 'b0')).events, 'b0').map(({ by, source }) => [by, source]);
  it('has everybody strike once, and leaves their turns alone', () => {
    expect(strikers(crew())).toEqual([['a0', 'command'], ['a1', 'command'], ['a2', 'command']]);
    const { state } = act(crew(), say('allHands', 'b0'));
    expect(activeUnit(state)!.id).toBe('a0');
    expect(state.order).toEqual(crew().order);
  });
  it('leaves out whoever sleeps, is Broken or fell', () => {
    const state = crew();
    unit(state, 'a1').status = { kind: 'sleep', turns: 2 };
    expect(strikers(state)).toEqual([['a0', 'command'], ['a2', 'command']]);
    Object.assign(unit(state, 'a2'), { broken: true, guard: 0 });
    expect(strikers(state)).toEqual([['a0', 'command']]);
    expect(strikers(fell(crew(), 'a1'))).toHaveLength(2);
  });
  it('spends nothing that was stored, and is not answered', () => {
    const state = crew();
    unit(state, 'a0').next = { power: 1, crit: true, guard: 1, hits: 0 };
    unit(state, 'b0').conditions = [condition('thorns', 1, 3, 'b0'), condition('counter', 1, 3, 'b0')];
    const { state: after, events } = act(state, say('allHands', 'b0'));
    expect(unit(after, 'a0').next).toEqual(unit(state, 'a0').next);
    expect(['a0', 'a1', 'a2'].flatMap((id) => hitsOn(events, id))).toEqual([]);
  });
  it('stops at a fallen foe', () => {
    const state = crew();
    unit(state, 'b0').hp = 1;
    expect(strikers(state)).toHaveLength(1);
  });
});
