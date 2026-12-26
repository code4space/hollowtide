import { describe, expect, it } from 'vitest';
import type { BattleEvent } from '@hollowtide/contracts';
import type { BattleState, Unit } from '../../src/engine/types.js';
import { TRAITS } from '../../src/content/traits.js';
import { act, attack, average, battle, cast, condition, conditions, dummy, effectOf, fighter, firstOf, hitsOn, only, passRound, unit, until } from './combat-kit.js';

const wear = (of: Unit, ...worn: Unit['conditions']) => { of.conditions.push(...worn); };
const hurt = (state: BattleState, ...ids: string[]) => { for (const id of ids) unit(state, id).hp = 1000; };
const healsOn = (events: BattleEvent[], id: string) => only(events, 'heal').filter((event) => event.unit === id);
const lostBy = (events: BattleEvent[], id: string) => hitsOn(events, id).reduce((sum, { amount }) => sum + amount, 0);

describe('a Heartstring', () => {
  const tie = effectOf('cupidkodok', 0, 'tie');
  const share = effectOf('cupidkodok', 0, 'heal').share;
  // Ties a1 to a2, the weaker one
  const tied = (prepare: (state: BattleState) => void = () => {}) => {
    const state = battle([fighter('Cupidkodok', { spd: 900 }), dummy(500), dummy(400), dummy(300)], [dummy(1)]);
    hurt(state, 'a1', 'a2');
    prepare(state);
    return act(state, cast('heartstring', 'a1'));
  };
  it('ties the target to the weakest other teammate and passes part of each heal on', () => {
    const { state, events } = tied();
    expect([unit(state, 'a1').conditions[0]!.tied, unit(state, 'a2').conditions[0]!.tied]).toEqual(['a2', 'a1']);
    const [own] = healsOn(events, 'a1');
    const [echo] = healsOn(events, 'a2');
    expect(own!.amount).toBeGreaterThanOrEqual(Math.round(4000 * share));
    expect(echo).toMatchObject({ amount: Math.round(own!.amount * tie.share), via: 'heartstring', by: 'a0' });
    expect(healsOn(events, 'a3')).toEqual([]);
  });
  it('passes on what did not fit as well', () => {
    const { events } = tied((state) => { unit(state, 'a1').hp = 3990; });
    expect(healsOn(events, 'a1')[0]!.amount).toBe(10);
    expect(healsOn(events, 'a2')[0]!.amount).toBeGreaterThanOrEqual(Math.round(4000 * share * tie.share));
  });
  it('sends nothing back, so two friends never heal each other for ever', () => {
    expect(tied().events.filter((event) => event.t === 'heal')).toHaveLength(2);
  });
  it('is cut on both ends when one of the pair faints', () => {
    const { state } = until(tied().state, 'b0');
    Object.assign(unit(state, 'a2'), { hp: 1, barrier: 0 });
    const { state: after, events } = act(state, attack('a2'));
    expect(unit(after, 'a2').fainted).toBe(true);
    expect(only(events, 'conditionEnd').filter(({ id }) => id === 'heartstring').map(({ unit: end }) => end).sort()).toEqual(['a1', 'a2']);
    expect([conditions(unit(after, 'a1')), conditions(unit(after, 'a2'))]).toEqual([[], []]);
  });
  it('has nobody to tie in a team of one, and still heals', () => {
    const alone = battle([fighter('Cupidkodok', { spd: 900 })], [dummy(1)]);
    hurt(alone, 'a0');
    const { state, events } = act(alone, cast('heartstring', 'a0'));
    expect(conditions(unit(state, 'a0'))).toEqual([]);
    expect(healsOn(events, 'a0')).toHaveLength(1);
  });
  it('cannot be stolen or swallowed', () => {
    const { state } = tied();
    const eater = battle([fighter('Nyaminyut', { spd: 900 })], [dummy(1)]);
    wear(unit(eater, 'b0'), { ...unit(state, 'a1').conditions[0]!, tied: 'b0' });
    expect(conditions(unit(act(eater, cast('nyam', 'b0')).state, 'b0'))).toEqual(['heartstring']);
  });
});

describe('somebody Smitten', () => {
  it('hits only the one who charmed it more softly', () => {
    const { amount } = effectOf('cupidkodok', 2, 'condition');
    const hit = (target: string, smitten: boolean) => {
      const state = battle([dummy(1), dummy(1)], [dummy(900)]);
      if (smitten) wear(unit(state, 'b0'), condition('smitten', amount!, 2, 'a0'));
      return average(Array.from({ length: 120 }, (_, i) => lostBy(act({ ...state, rng: i * 7919 }, attack(target)).events, target)));
    };
    expect(hit('a0', true) / hit('a0', false)).toBeCloseTo(1 - amount!, 1);
    expect(hit('a1', true)).toBeCloseTo(hit('a1', false), 5);
  });
});

describe('Nyam', () => {
  const table = () => battle([fighter('Nyaminyut', { spd: 900 }), dummy(800)], [dummy(1), dummy(1)]);
  const eat = (state: BattleState, target: string) => act(state, cast('nyam', target));
  it('takes the bad from a friend first, then the good', () => {
    let state = table();
    unit(state, 'a1').status = { kind: 'burn', turns: 3 };
    wear(unit(state, 'a1'), condition('atkUp', 0.3, 5), condition('defDown', 0.3, 5));
    const left: string[][] = [];
    for (let i = 0; i < 3; i++) {
      unit(state, 'a0').skills[0]!.cooldown = 0;
      state = until(eat(state, 'a1').state, 'a0').state;
      left.push([...(unit(state, 'a1').status ? ['status'] : []), ...conditions(unit(state, 'a1'))]);
    }
    expect(left).toEqual([['atkUp', 'defDown'], ['atkUp'], []]);
    expect(unit(state, 'a0').conditions.find(({ id }) => id === 'echoes')!.stock).toBe(3);
  });
  it('takes the good from a foe first', () => {
    const state = table();
    wear(unit(state, 'b0'), condition('defDown', 0.3, 5), condition('atkUp', 0.3, 5));
    expect(conditions(unit(eat(state, 'b0').state, 'b0'))).toEqual(['defDown']);
  });
  it('finds nothing on an empty field, and only raises its barrier', () => {
    for (const target of ['a0', 'a1', 'b0']) {
      const { state } = eat(table(), target);
      expect(conditions(unit(state, 'a0'))).toEqual([]);
      expect(unit(state, 'a0').barrier).toBeGreaterThan(0);
    }
  });
  it('is no attack, so neither a dare nor hiding stops it, but the fallen are left alone', () => {
    const state = table();
    unit(state, 'b1').taunting = true;
    unit(state, 'b0').hidden = true;
    wear(unit(state, 'b0'), condition('atkUp', 0.3, 5));
    expect(conditions(unit(eat(state, 'b0').state, 'b0'))).toEqual([]);
    Object.assign(unit(state, 'b0'), { hp: 0, fainted: true });
    expect(() => eat(state, 'b0')).toThrow('Pick somebody who still stands');
  });
  it('comes back out as one pulse, harder for each effect', () => {
    const hold = (stock: number) => {
      const state = table();
      if (stock) wear(unit(state, 'a0'), { ...condition('echoes', 0), stock });
      return act(state, cast('nyut', 'b0'));
    };
    const { perHeld } = effectOf('nyaminyut', 2, 'hit');
    const loud = hold(2);
    expect(lostBy(loud.events, 'b0') / lostBy(hold(0).events, 'b0')).toBeCloseTo(1 + 2 * perHeld!, 0);
    expect(hitsOn(loud.events, 'b1')).toHaveLength(1);
    expect(conditions(unit(loud.state, 'a0'))).toEqual([]);
  });
  it('turns into healing for the branch that sings', () => {
    const sing = (stock: number) => {
      const state = battle([fighter('Nyamelody', { spd: 900 }), dummy(800)], [dummy(1)]);
      hurt(state, 'a0', 'a1');
      if (stock) wear(unit(state, 'a0'), { ...condition('echoes', 0), stock });
      const step = act(state, cast('musicBox', 'a0'));
      return { left: conditions(unit(step.state, 'a0')), healed: healsOn(step.events, 'a1').at(-1)!.amount };
    };
    expect(sing(3).healed).toBeGreaterThan(sing(0).healed * 1.5);
    expect(sing(3).left).toEqual([]);
  });
});

describe('glass and threads', () => {
  const glass = effectOf('glasshush', 0, 'glass');
  const threads = effectOf('threadle', 0, 'condition');
  const scene = ({ pane = false, spool = false, stock = 100_000 } = {}) => {
    const state = battle([fighter('Glasshush', { spd: 3 }), dummy(1), fighter('Loominous', { spd: 2 })], [dummy(900)]);
    if (pane) wear(unit(state, 'a0'), { ...condition('glass', glass.share, 3, 'a0'), stock });
    if (spool) wear(unit(state, 'a1'), { id: 'threads', amount: threads.amount!, turns: 1, until: 'a2', since: 0, by: 'a2' });
    return act(state, attack('a1'));
  };
  it('share one hit: the glass first, the threads from what is left', () => {
    const plain = lostBy(scene().events, 'a1');
    const both = scene({ pane: true, spool: true });
    const [first, second] = only(both.events, 'caught');
    expect([first, second]).toMatchObject([{ how: 'glass', by: 'a0', unit: 'a1' }, { how: 'threads', by: 'a2', unit: 'a1' }]);
    const near = (value: number, wanted: number) => expect(Math.abs(value - wanted)).toBeLessThanOrEqual(2);
    near(first!.amount, plain * glass.share);
    near(second!.amount, plain * (1 - glass.share) * threads.amount!);
    near(lostBy(both.events, 'a1') + first!.amount + second!.amount, plain);
    expect(second!.left).toBe(second!.amount);
  });
  it('hand the caught part back as healing when the threads end', () => {
    const { state, events } = scene({ spool: true });
    const { state: after, events: later } = until(state, 'a2');
    const { amount } = only(events, 'caught')[0]!;
    expect(healsOn(later, 'a1').find(({ via }) => via === 'threads')).toMatchObject({ amount, by: 'a2' });
    expect(conditions(unit(after, 'a1'))).toEqual([]);
  });
  it('pay out once when somebody steals them', () => {
    const state = battle([fighter('Strandelope', { spd: 900 })], [dummy(1)]);
    hurt(state, 'b0');
    wear(unit(state, 'b0'), { id: 'threads', amount: threads.amount!, turns: 2, until: 'b0', since: 0, by: 'b0', stock: 500 });
    const { state: after, events } = act(state, cast('mirrorRun'));
    expect(only(events, 'heal').filter(({ via }) => via === 'threads').map(({ unit: who, amount }) => [who, amount])).toEqual([['b0', 500]]);
    expect(unit(after, 'a0').conditions.map(({ id, stock = 0 }) => [id, stock])).toEqual([['threads', 0]]);
  });
  it('slow whoever hits through the threads', () => {
    expect(conditions(unit(scene({ spool: true }).state, 'b0'))).toEqual(['spdDown']);
    expect(conditions(unit(scene().state, 'b0'))).toEqual([]);
  });
  it('break when full, still take the whole share of that hit, and let the snow out', () => {
    const plain = lostBy(scene().events, 'a1');
    const { state, events } = scene({ pane: true, stock: 5 });
    expect(only(events, 'caught')[0]).toMatchObject({ left: 0 });
    expect(Math.abs(lostBy(events, 'a1') - plain * (1 - glass.share))).toBeLessThanOrEqual(2);
    expect(only(events, 'conditionEnd')).toContainEqual({ t: 'conditionEnd', unit: 'a0', id: 'glass' });
    expect(conditions(unit(state, 'b0'))).toContain('spdDown');
    expect(only(events, 'damage').filter(({ source }) => source === 'splinters')).toMatchObject([{ unit: 'b0', by: 'a0' }]);
  });
  it('hold the snow in when the glass only times out', () => {
    let state = act(battle([fighter('Glasshush', { spd: 900 })], [dummy(1)]), cast('underGlass', 'a0')).state;
    expect(unit(state, 'a0').conditions).toMatchObject([{ id: 'glass', stock: Math.round(4000 * glass.scale) }]);
    for (let i = 0; i <= glass.turns; i++) state = passRound(state).state;
    expect([conditions(unit(state, 'a0')), conditions(unit(state, 'b0'))]).toEqual([[], []]);
  });
  it('shelter nobody once the bearer is down', () => {
    const state = battle([fighter('Glasshush', { spd: 3 }), dummy(1)], [dummy(900), dummy(800)]);
    wear(unit(state, 'a0'), { ...condition('glass', glass.share, 3, 'a0'), stock: 100_000 });
    unit(state, 'a0').hp = 1;
    const fallen = act(state, attack('a0')).state;
    expect(unit(fallen, 'a0').fainted).toBe(true);
    expect(only(act(fallen, attack('a1')).events, 'caught')).toEqual([]);
  });
});

describe('Room for One', () => {
  const give = effectOf('floeling', 0, 'give');
  const start = () => {
    const state = battle([fighter(firstOf('floeling'), { spd: 900 }), dummy(1), dummy(1)], [dummy(1)]);
    Object.assign(unit(state, 'a0'), { barrier: 300, barrierRound: 1 });
    return state;
  };
  it('gives the whole barrier away, the old part too', () => {
    const { state } = act(start(), cast('roomForOne', 'a1'));
    expect([unit(state, 'a0').barrier, unit(state, 'a2').barrier]).toEqual([0, 0]);
    expect(unit(state, 'a1').barrier).toBeGreaterThan(300 * give.share);
  });
  it('keeps it when aimed at itself', () => {
    expect(unit(act(start(), cast('roomForOne', 'a0')).state, 'a0').barrier).toBeGreaterThan(300);
  });
  it('gives as much to everybody', () => {
    const { state } = act(start(), cast('roomForAll', 'a0'));
    expect(unit(state, 'a0').barrier).toBe(0);
    expect(unit(state, 'a1').barrier).toBe(unit(state, 'a2').barrier);
  });
  it('starts from ice that does not melt between rounds', () => {
    expect(unit(until(passRound(start()).state, 'a0').state, 'a0').barrier).toBeGreaterThanOrEqual(300);
  });
});

describe('fire', () => {
  const smoke = (kit: 'snuffOut' | 'lastLight', burning: boolean) => {
    const state = battle([fighter('Vixtinguish', { spd: 900 })], [dummy(1)]);
    if (burning) unit(state, 'b0').status = { kind: 'burn', turns: 3 };
    return act(state, cast(kit));
  };
  it('makes Snuff Out hit harder, and goes out', () => {
    const { by } = effectOf('snuffox', 0, 'hit').bonus!;
    const mean = (burning: boolean) => {
      const state = battle([fighter('Vixtinguish', { spd: 900 })], [dummy(1)]);
      if (burning) unit(state, 'b0').status = { kind: 'burn', turns: 3 };
      return average(Array.from({ length: 200 }, (_, i) => lostBy(act({ ...state, rng: i * 7919 }, cast('snuffOut')).events, 'b0')));
    };
    expect(mean(true) / mean(false)).toBeCloseTo(1 + by, 1);
    const { state } = smoke('snuffOut', true);
    expect(unit(state, 'b0').status).toBeNull();
    expect(conditions(unit(state, 'a0'))).toEqual(['evasion']);
  });
  it('gives nothing when there was none', () => {
    expect(conditions(unit(smoke('snuffOut', false).state, 'a0'))).toEqual([]);
    expect(unit(smoke('lastLight', false).state, 'b0').status).toBeNull();
  });
  it('leaves embers for the next hit, if there was one to put out', () => {
    expect(unit(smoke('snuffOut', true).state, 'a0').next).toMatchObject({ power: TRAITS.snuffox.rules.stokes!.by });
    expect(unit(smoke('snuffOut', false).state, 'a0').next).toBeNull();
  });
  it('comes with every plain attack', () => {
    const { state } = act(battle([fighter('Snuffox', { spd: 900 })], [dummy(1)]), attack());
    expect(unit(state, 'b0').status?.kind).toBe('burn');
  });
});
