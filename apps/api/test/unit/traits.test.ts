import type { BattleAction } from '@hollowtide/contracts';
import { describe, expect, it } from 'vitest';
import type { KitId } from '../../src/content/roster.js';
import { TRAITS } from '../../src/content/traits.js';
import { averageDamage, critChance, expectedDamage } from '../../src/engine/damage.js';
import { barrierFor } from '../../src/engine/rules.js';
import type { BattleState, Unit } from '../../src/engine/types.js';
import { MOMENTUM } from '../../src/engine/vitals.js';
import { act, attack, battle, begin, cast, condition, defend, dummy, effectOf, fighter, firstOf, hitsOn, lastOf, only, passRound, STURDY, unit, until } from './combat-kit.js';

const blow = { element: 'gale' as const, power: 1 };
const damage = (state: BattleState, from = 'a0', to = 'b0') => expectedDamage(state, unit(state, from), unit(state, to), blow);
const named = (kit: KitId) => TRAITS[kit].name;
const shown = (events: Parameters<typeof only>[0]) => only(events, 'trait').map(({ unit: id, name }) => [id, name]);

// Damage with the reason present over damage without it
function gain(kit: KitId, change: (state: BattleState) => void) {
  const state = battle([fighter(lastOf(kit), { spd: 500 }), dummy(400)], [dummy(900), dummy(1)]);
  const on = structuredClone(state);
  change(on);
  const bare = (each: BattleState) => damage({ ...each, units: each.units.map((u) => (u.id === 'a0' ? { ...u, masked: true } : u)) });
  return damage(on) / bare(on) / (damage(state) / bare(state));
}

describe('traits that change a hit', () => {
  it.each([
    ['cinderkid', 1.36, (s) => { unit(s, 'a0').hp = 900; }], ['quarrat', 1.35, (s) => { unit(s, 'b0').broken = true; }],
    ['quarrat', 1.35, (s) => { unit(s, 'b0').status = { kind: 'burn', turns: 2 }; }], ['hollowulf', 1.3, (s) => { unit(s, 'b0').hitIn = s.round; }],
    ['stoatiletto', 1.65, (s) => { unit(s, 'a1').taunting = true; }],
    ['nudibrat', 1.4, (s) => { unit(s, 'b0').status = { kind: 'poison', turns: 2 }; }], ['shortfuse', 1.25, (s) => { unit(s, 'a0').hp = 1000; }],
    ['hollowulf', 1.25, (s) => { unit(s, 'a1').hp = 0; }], ['prismite', 1.12, (s) => { unit(s, 'a0').streak = { target: 'b0', hits: 2 }; }],
  ] as [KitId, number, (state: BattleState) => void][])('%s gains %f when its moment comes', (kit, factor, change) => {
    // Attack counts almost squared
    const upTo = ['cinderkid', 'hollowulf'].includes(kit) ? factor ** 2 : factor + 0.001;
    expect(gain(kit, change)).toBeGreaterThanOrEqual(factor - 0.001);
    expect(gain(kit, change)).toBeLessThanOrEqual(upTo);
  });
  it('looks at who has acted, and who is fastest', () => {
    const state = battle([fighter('Strandelope', { spd: 500 }), fighter('Anglurk', { spd: 499 }), fighter('Stormanta', { spd: 498 })], [dummy(900), dummy(1)]);
    const now = until(state, 'a0').state;
    expect(damage(now, 'a0', 'b1') / damage(now, 'a0', 'b0')).toBeCloseTo(1.4);
    unit(now, 'b0').conditions = [condition('spdDown', 0.3)];
    expect(damage(now, 'a0', 'b1') / damage(now, 'a0', 'b0')).toBeCloseTo(1);
    unit(now, 'b0').conditions = [];
    expect(damage(now, 'a1', 'b0') / damage(now, 'a1', 'b1')).toBeCloseTo(1.25);
    const slow = damage(now, 'a2', 'b0');
    unit(now, 'a2').spd = 5000;
    expect(damage(now, 'a2', 'b0') / slow).toBeCloseTo(1.45);
  });
  it('takes less from the first hit of a round only', () => {
    const state = battle([fighter('Maelshield', { spd: 900 })], [dummy(3), dummy(2)]);
    const [first, second] = [damage(state, 'b0', 'a0'), damage({ ...state, units: state.units.map((u) => ({ ...u, hitIn: state.round })) }, 'b0', 'a0')];
    expect(first / second).toBeCloseTo(0.7);
    const struck = act(act(state, defend).state, attack('a0'));
    expect(shown(struck.events)).toEqual([['a0', named('brinepup')]]);
    expect(unit(struck.state, 'a0').hitIn).toBe(1);
  });
  it.each([['mangrave', undefined], ['auroray', 'chill'], ['lampinch', 'marked'], ['bogre', 'poison']] as [KitId, string | undefined][])('%s softens hits on the team', (kit, on) => {
    const state = battle([fighter(lastOf(kit), { spd: 900 }), dummy(800)], [dummy(1)]);
    if (on === 'chill' || on === 'poison') unit(state, 'b0').status = { kind: on, turns: 2 };
    if (on === 'marked') unit(state, 'b0').conditions = [condition('marked', 0.2)];
    const guarded = damage(state, 'b0', 'a1');
    unit(state, 'a0').hp = 0;
    expect(guarded / damage(state, 'b0', 'a1')).toBeCloseTo({ mangrave: 1 - TRAITS.mangrave.rules.shelter!, auroray: 0.8, lampinch: 0.75, bogre: 0.85 }[kit as string]!);
  });
  it('sharpens critical hits', () => {
    const chance = (kit: KitId, status: Unit['status']) => {
      const state = battle([fighter(lastOf(kit), { spd: 900 })], [dummy()]);
      unit(state, 'b0').status = status;
      return [critChance(state, unit(state, 'a0'), unit(state, 'b0'), blow), averageDamage(state, unit(state, 'a0'), unit(state, 'b0'), blow) / damage(state)];
    };
    expect(chance('hopfuse', { kind: 'shock', turns: 2 })[0]! - chance('hopfuse', null)[0]!).toBeCloseTo(TRAITS.hopfuse.rules.critAgainst!.by);
    const marked = battle([fighter('Borealynx', { spd: 900 })], [dummy()]);
    const calm = critChance(marked, unit(marked, 'a0'), unit(marked, 'b0'), blow);
    unit(marked, 'b0').conditions = [condition('marked', 0.25)];
    expect(critChance(marked, unit(marked, 'a0'), unit(marked, 'b0'), blow) - calm).toBeCloseTo(TRAITS.borealynx.rules.critAgainst!.by);
    expect(chance('stoatiletto', null)[1]).toBeCloseTo(1.08);
    expect(chance('borealynx', null)[1]).toBeCloseTo(1.04);
  });
  it('a roll protects whoever rolls', () => {
    const state = battle([fighter('Tumbleslate', { spd: 900 })], [dummy()]);
    const still = damage(state, 'b0', 'a0');
    unit(state, 'a0').conditions = [condition('rolling', 0.3)];
    expect(damage(state, 'b0', 'a0') / still).toBeCloseTo(1 - TRAITS.tumbleslate.rules.curled!);
  });
  it.each([['hopfuse', 'chainSpark', 'shock'], ['snuffox', 'lastLight', 'burn']] as const)('%s may leave something behind with an attack and with a skill', (kit, skill, kind) => {
    const { brands } = TRAITS[kit].rules;
    const share = (action: BattleAction, status: Unit['status'] = null) => Array.from({ length: 300 }, (_, seed) => {
      const state = battle([fighter(firstOf(kit), { spd: 900 })], [dummy()], { seed: seed * 31 + 1 });
      unit(state, 'b0').status = status;
      const { events } = act(state, action);
      return only(events, 'status').some((event) => event.kind === kind) && shown(events).length > 0;
    }).filter(Boolean).length / 300;
    expect(Math.abs(share(attack()) - brands!.chance)).toBeLessThan(0.1);
    expect(Math.abs(share(cast(skill)) - brands!.chance)).toBeLessThan(0.1);
    // Not twice
    expect(share(attack(), { kind, turns: 2 })).toBe(0);
  });
  it('a critical hit feeds the hunter', () => {
    const state = battle([fighter('Borealynx', { spd: 900 })], [dummy()]);
    Object.assign(unit(state, 'a0'), { hp: 1000, next: { power: 0, crit: true, guard: 0, hits: 0 } });
    const { events } = act(state, attack());
    expect(shown(events)).toContainEqual(['a0', named('borealynx')]);
    expect(only(events, 'heal')[0]).toMatchObject({ unit: 'a0', amount: 4000 * TRAITS.borealynx.rules.critHeals! });
  });
});

describe('traits that answer a hit', () => {
  it.each([['briarmour', 0.3], ['bogre', 0.35]] as [KitId, number][])('%s answers about %f of the hits', (kit, chance) => {
    let answered = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const state = act(battle([fighter(lastOf(kit), { spd: 900 })], [dummy()], { seed: seed * 31 }), defend).state;
      const { events } = act(state, attack('a0'));
      if (only(events, 'status').length + only(events, 'condition').length) answered += 1;
    }
    expect(Math.abs(answered / 300 - chance)).toBeLessThan(0.09);
  });
  it('stores power with every hit, up to a limit, without a word', () => {
    const state = act(battle([fighter('Coilossus', { spd: 900 })], [dummy()]), defend).state;
    const { state: once, events } = act(state, attack('a0'));
    expect(unit(once, 'a0').next).toMatchObject({ power: 0.2 });
    expect(only(events, 'effect')).toEqual([]);
    unit(state, 'a0').next = { power: 0.8, crit: false, guard: 0, hits: 0 };
    expect(unit(act(state, attack('a0')).state, 'a0').next!.power).toBeCloseTo(0.9);
  });
  it('a breaking reef poisons and chips the attacker', () => {
    const state = act(battle([fighter('Nudibastion', { spd: 900 })], [dummy()]), defend).state;
    Object.assign(unit(state, 'a0'), { barrier: 1 });
    const { state: after, events } = act(state, attack('a0'));
    expect(shown(events)).toEqual([['a0', named('nudibastion')]]);
    expect(unit(after, 'b0')).toMatchObject({ guard: 2, status: { kind: 'poison' } });
  });
});

describe('traits for the team', () => {
  it('open the battle', () => {
    const { state, events, opening } = begin([fighter('Rimeregent'), dummy(5), dummy(4, { stats: { hp: 900, atk: 60, def: 100, spd: 4 } })], [fighter('Dolmenace'), fighter('Halcyora', { spd: 100 }), dummy(100)]);
    expect(['a0', 'a1', 'a2'].map((id) => unit(state, id).barrier > 0)).toEqual([true, true, true]);
    expect(unit(state, 'b0')).toMatchObject({ guard: 4, maxGuard: 4 });
    expect(unit(state, 'b2').spd).toBeGreaterThan(unit(battle([dummy()], [dummy(5), dummy(5), dummy(100)]), 'b2').spd);
    expect(shown(events)).toEqual([['a0', named('erminkle')], ['b0', named('cairnlet')], ['b1', named('halcyora')]]);
    expect(unit(opening, 'a0').barrier).toBe(0);
  });
  it('hurry the slowest teammate, whoever that is', () => {
    const speeds = (...others: number[]) => battle([fighter('Halcyora', { spd: 100 }), ...others.map((spd) => dummy(spd))], [dummy()]).units.filter(({ side }) => side === 0).map(({ spd }) => spd);
    const faster = 1 + TRAITS.halcyora.rules.swift!;
    expect(speeds(60, 200)).toEqual([100, 60 * faster, 200]);
    expect(speeds(200, 300)).toEqual([100, 200 * faster, 300]);
    expect(speeds()).toEqual([100]);
  });
  it('make poison last longer, whoever of the team causes it', () => {
    const turns = (friend: string) => only(act(battle([fighter('Nudibrat', { spd: 900 }), fighter(friend, { spd: 5 })], [dummy()]), cast('murkNeedle')).events, 'status')[0]!.turns;
    expect(turns('Toadstork') - turns('Slagbuck')).toBe(3);
  });
  it('turn poison on a foe into health for the weakest', () => {
    const state = battle([fighter('Apothecat', { spd: 900 }), dummy(800), dummy(700)], [dummy(600), dummy(1)]);
    Object.assign(unit(state, 'a1'), { hp: 1000 });
    Object.assign(unit(state, 'a2'), { hp: 2000 });
    unit(state, 'b0').status = { kind: 'poison', turns: 3 };
    const { events } = until(act(state, defend).state, 'b0');
    expect(only(events, 'heal')).toMatchObject([{ unit: 'a1', amount: 200, by: 'a0' }]);
  });
  it('shorten statuses for friends and stretch poison for foes', () => {
    const poisoned = (mine: string, friend: string) => {
      const { events } = act(battle([fighter(mine, { spd: 900 })], [dummy(), fighter(friend)]), cast('sporeCloud'));
      return only(events, 'status')[0]!.turns;
    };
    expect([poisoned('Toadstork', 'Slagbuck'), poisoned('Toadstork', 'Hedgerow')]).toEqual([7, 6]);
  });
  it('keep minds clear and coats warm', () => {
    const state = battle([fighter('Lullamoth', { spd: 900 }), fighter('Requimoth', { spd: 800 }), fighter('Erminkle', { spd: 700 })], [dummy(3), fighter('Amethowl', { spd: 2 }), fighter('Yaklet', { spd: 1 })]);
    for (let seed = 1; seed < 20; seed++) expect(unit(act({ ...state, rng: seed * 9 }, cast('hush', 'b0')).state, 'b0').status).toBeNull();
    const now = act(act(state, defend).state, cast('dirge', 'b0')).state;
    expect(unit(now, 'b0')).toMatchObject({ status: null, conditions: [] });
    for (let seed = 1; seed < 20; seed++) expect(unit(act({ ...now, rng: seed * 9 }, cast('coldShoulder', 'b2')).state, 'b2').status).toBeNull();
    const ticks = (name: string) => {
      const sick = battle([dummy(900)], [fighter(name)]);
      unit(sick, 'b0').status = { kind: 'poison', turns: 2 };
      return only(act(sick, defend).events, 'tick')[0]!.amount;
    };
    expect(ticks('Yaklet') * 2).toBe(ticks('Slagbuck'));
  });
  it('heal more when it is needed, or when the kettle has boiled', () => {
    const healed = (name: string, id: string, hp: number, round: number) => {
      const state = battle([fighter(name, { spd: 900 }), dummy(5)], [dummy()]);
      unit(state, 'a1').hp = hp;
      return only(act({ ...state, round }, cast(id, 'a1')).events, 'heal')[0]!.amount;
    };
    expect(healed('Samovulture', 'warmDraught', 1000, 4) / healed('Samovulture', 'warmDraught', 1000, 1)).toBeCloseTo(1.24, 2);
    expect(healed('Samovulture', 'warmDraught', 1000, 20) / healed('Samovulture', 'warmDraught', 1000, 1)).toBeCloseTo(1.4, 2);
    const state = battle([fighter('Medusong', { spd: 900 }), dummy(5)], [dummy()]);
    Object.assign(unit(state, 'a1'), { hp: 1500, wounds: [[101, 1000]] });
    expect(only(act(state, cast('ebbBack', 'a1')).events, 'heal')[0]!.amount).toBe(1000 * effectOf('dewmote', 0, 'restore').share * 1.5);
  });
  it('warm the stove, spring the moss, hum along', () => {
    const state = battle([fighter('Kilnadillo', { spd: 900 }), fighter('Mosshenge', { spd: 800 }), fighter('Regalamp', { spd: 1 })], [dummy(700)]);
    unit(state, 'a0').hp = 1000;
    unit(state, 'b0').status = { kind: 'burn', turns: 3 };
    const mossy = act(state, defend);
    expect(only(mossy.events, 'heal').filter((event) => event.unit === 'a0')).toMatchObject([{ amount: 160, by: 'a1' }]);
    const next = act(mossy.state, attack());
    expect(next.state.momentum[0] - mossy.state.momentum[0]).toBe(MOMENTUM.attack + TRAITS.filabee.rules.hums!);
    const calm = act(mossy.state, cast('mossBed', 'a2'));
    expect(calm.state.momentum[0] - mossy.state.momentum[0]).toBe(TRAITS.filabee.rules.hums);
    const own = until(calm.state, 'a2').state;
    expect(act(own, cast('royalJelly', 'a0')).state.momentum[0]).toBe(own.momentum[0]);
    expect(only(next.events, 'heal').filter((event) => event.unit === 'a0')).toMatchObject([{ amount: 240, by: 'a0' }]);
    unit(mossy.state, 'a2').hp = 1000;
    expect(only(act(mossy.state, attack()).events, 'heal').filter((event) => event.unit === 'a2')).toContainEqual(expect.objectContaining({ amount: 120, by: 'a0' }));
  });
  it('catch the first fall below a third, once each', () => {
    const state = battle([dummy(900)], [dummy(5), fighter('Nimbaram')]);
    unit(state, 'b0').hp = 1300;
    const once = act(state, defend);
    const barriers = only(once.events, 'barrier').filter((event) => event.unit === 'b0');
    expect(barriers[0]).toMatchObject({ amount: Math.round(barrierFor(state, unit(state, 'b0')) * 0.9), by: 'b1' });
    const later = passRound(until(once.state, 'a0').state);
    expect(shown(later.events)).toEqual([]);
  });
  it('mourn, and take a last spark along', () => {
    const state = battle([dummy(900, { stats: { hp: 4000, atk: 900, def: 100, spd: 900 } })], [fighter('Shortfuse', { spd: 3 }), fighter('Requimoth', { spd: 2 })]);
    unit(state, 'b0').hp = 1;
    unit(state, 'b1').hp = 1000;
    const { events, state: after } = act(state, attack());
    expect(only(events, 'faint')).toEqual([{ t: 'faint', unit: 'b0', by: 'a0' }]);
    expect(hitsOn(events, 'a0')).toMatchObject([{ source: 'fuse', by: 'b0' }]);
    expect(unit(after, 'b1').conditions).toMatchObject([{ id: 'atkUp', amount: TRAITS.mopewing.rules.mourners }]);
  });
  it('sleepers of the Sandman wake from the second hit', () => {
    const state = battle([dummy(900), fighter('Lullamoth', { spd: 800 })], [dummy()]);
    unit(state, 'b0').status = { kind: 'sleep', turns: 9 };
    const once = act(state, attack());
    expect(unit(once.state, 'b0').status?.kind).toBe('sleep');
    expect(unit(act(once.state, attack()).state, 'b0').status).toBeNull();
  });
  it('a knockout gives the runner one more turn, once', () => {
    const state = battle([fighter('Blazehart', { spd: 900 }), dummy(5)], [dummy(3), dummy(2), dummy(1)]);
    for (const id of ['b0', 'b1']) unit(state, id).hp = 1;
    const once = act(state, attack());
    expect(once.state.order[once.state.turn]).toBe('a0');
    const twice = act(once.state, attack('b1'));
    expect(twice.state.order[twice.state.turn]).toBe('a1');
  });
  it('a Break gives the salvager a barrier, whoever broke it', () => {
    const state = battle([dummy(900, { elements: ['tide'] }), fighter('Wreckluse', { spd: 5 })], [fighter('Slagbuck')]);
    unit(state, 'b0').guard = 1;
    expect(only(act(state, attack()).events, 'barrier')[0]).toMatchObject({ unit: 'a1' });
  });
  it('big lungs hold a barrier for one more round', () => {
    expect(barrierLeft('Bellowhale')).toBe(true);
    expect(barrierLeft('Slagbuck')).toBe(false);
  });
  it('opens the spare bottle for the first teammate below 35%, once', () => {
    const state = battle([fighter('Tonicat', { spd: 900 }), dummy(3), dummy(2)], [dummy(800, { stats: { ...STURDY, spd: 800 } })]);
    for (const id of ['a1', 'a2']) unit(state, id).hp = 1405;
    const bottled = (step: ReturnType<typeof act>, id: string) => only(step.events, 'heal').filter(({ unit: healed }) => healed === id).map(({ amount }) => amount);
    const first = act(act(state, defend).state, attack('a1'));
    expect(bottled(first, 'a1')).toEqual([Math.round(4000 * TRAITS.tonicat.rules.bottle!)]);
    expect(shown(first.events)).toContainEqual(['a0', named('tonicat')]);
    const later = until(first.state, 'b0').state;
    unit(later, 'a2').barrier = 0;
    const second = act(later, attack('a2'));
    expect(unit(second.state, 'a2').hp).toBeLessThan(1400);
    expect(bottled(second, 'a2')).toEqual([]);
  });
});

function barrierLeft(name: string) {
  const state = act(battle([fighter(name, { spd: 900 })], [dummy()]), defend).state;
  return unit(act(state, defend).state, 'a0').barrier > 0;
}
