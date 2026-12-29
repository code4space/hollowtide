import { describe, expect, it } from 'vitest';
import { ARRIVAL_KITS } from '../../src/content/kits/arrivals.js';
import { ARRIVAL_MASTERIES } from '../../src/content/masteries/arrivals.js';
import { MOST_CLOVER } from '../../src/content/conditions.js';
import { explain } from '../../src/content/facts.js';
import type { KitId } from '../../src/content/roster.js';
import { likes, type Cue } from '../../src/content/set-up.js';
import { skillsFor } from '../../src/content/skills.js';
import { giftsOf } from '../../src/content/talents.js';
import { TRAITS } from '../../src/content/traits.js';
import { averageDamage, slipChance } from '../../src/engine/damage.js';
import { judge, runEffects } from '../../src/engine/effects/index.js';
import { Foresight } from '../../src/engine/foresight.js';
import { elementOf, foesOf, stockOf } from '../../src/engine/rules.js';
import { battleView } from '../../src/engine/view.js';
import type { BattleState, Unit, UnitSetup } from '../../src/engine/types.js';
import { addMomentum, heal, raiseBarrier } from '../../src/engine/vitals.js';
import { inflict } from '../../src/engine/ailments.js';
import { act, attack, battle, cast, condition, conditions, defend, dummy, effectOf, fighter, firstOf, hitsOn, lastOf, only, passRound, slotOf, ultimateEffect, unit, unleash, until } from './combat-kit.js';
import { checkWords } from './ability-kit.js';

const SEEDS = Array.from({ length: 30 }, (_, i) => i * 7919 + 1);
const again = (state: BattleState, seed: number): BattleState => ({ ...structuredClone(state), rng: seed });
const rules = (kit: KitId) => TRAITS[kit].rules;
// The new one first, two friends behind it, three patient foes
function field(kit: KitId, over: Partial<UnitSetup> & { spd?: number } = {}, foes: UnitSetup[] = [dummy(3), dummy(2), dummy(1)], seed = 11): BattleState {
  const state = battle([fighter(lastOf(kit), { spd: 900, ...over }), dummy(800), dummy(700)], foes, { seed });
  state.momentum = [100, 0];
  // Even whoever starts late is up here
  state.order = ['a0', ...state.order.filter((id) => id !== 'a0')];
  return state;
}
const skillOf = (kit: KitId, slot: 0 | 1 | 2) => slotOf(lastOf(kit), slot).id;
const use = (state: BattleState, kit: KitId, slot: 0 | 1 | 2, target = 'b0') => act(state, cast(skillOf(kit, slot), target));
const wear = (of: Unit, ...worn: Unit['conditions']) => { of.conditions.push(...worn); };
const counted = (id: Unit['conditions'][number]['id'], stock: number, amount = 0): Unit['conditions'][number] => ({ ...condition(id, amount, 0), stock });
const scene = (state: BattleState) => ({ state, events: [] });

describe('bread that rises', () => {
  const { rises, padded } = rules('crumbino');
  it('rises with every hit it takes, up to its limit', () => {
    let state = battle([dummy(900)], [fighter(lastOf('crumbino'), { spd: 1 })]);
    for (let hits = 1; hits <= rises! + 2; hits++) {
      state = act(state, attack()).state;
      expect(stockOf(unit(state, 'b0'), 'rise')).toBe(Math.min(rises!, hits));
      state = until(state, 'a0').state;
    }
  });
  it('takes less for each time it has risen', () => {
    const state = field('crumbino');
    const [bread, foe] = [unit(state, 'a0'), unit(state, 'b0')];
    const plain = averageDamage(state, foe, bread, { element: 'gale', power: 1 });
    wear(bread, counted('rise', 3));
    expect(averageDamage(state, foe, bread, { element: 'gale', power: 1 })).toBeCloseTo(plain * (1 - 3 * padded!.by), 5);
  });
  it('shares all of it with the team, and starts again', () => {
    const fed = (stock: number) => {
      const state = field('crumbino');
      if (stock) wear(unit(state, 'a0'), counted('rise', stock));
      unit(state, 'a1').hp = 100;
      const { state: after, events } = use(state, 'crumbino', 2, 'a0');
      return { healed: only(events, 'heal').find(({ unit: id }) => id === 'a1')!.amount, barrier: unit(after, 'a2').barrier, left: stockOf(unit(after, 'a0'), 'rise') };
    };
    const { share, perStack } = effectOf('crumbino', 2, 'heal');
    const [flat, high] = [fed(0), fed(4)];
    expect(high.healed / flat.healed).toBeCloseTo((share + 4 * perStack!.by) / share, 1);
    expect(high.barrier).toBeGreaterThan(flat.barrier * 2);
    expect(high.left).toBe(0);
  });
  it('is full when it comes out of the oven, and stays full', () => {
    const { state } = act(field('crumbino'), unleash('a0'));
    expect(stockOf(unit(state, 'a0'), 'rise')).toBe(rises);
  });
});

describe('smoke that lights', () => {
  const smoky = (turns = 3) => {
    const state = field('chimlet');
    unit(state, 'b0').status = { kind: 'poison', turns };
    return state;
  };
  it('lets a burn take the place of poison, which hurts at once', () => {
    const state = smoky();
    const place = scene(state);
    const before = unit(state, 'b0').hp;
    expect(inflict(place, unit(state, 'b0'), 'burn', unit(state, 'a1'))).toBe(true);
    expect(unit(state, 'b0').status?.kind).toBe('burn');
    expect(before - unit(state, 'b0').hp).toBe(Math.round(unit(state, 'b0').maxHp * 0.08) * rules('chimlet').lights!);
  });
  it('goes off over a fire as well, which stays', () => {
    const state = field('chimlet');
    const foe = unit(state, 'b0');
    foe.status = { kind: 'burn', turns: 2 };
    const before = foe.hp;
    expect(inflict(scene(state), foe, 'poison', unit(state, 'a1'))).toBe(true);
    expect(foe.status).toEqual({ kind: 'burn', turns: 2 });
    expect(before - foe.hp).toBe(Math.round(foe.maxHp * 0.08 * rules('chimlet').lights!));
  });
  it('tells the AI that a match on fresh smoke wastes most of it', () => {
    const [fresh, old] = [smoky(4), smoky(1)];
    const worth = (state: BattleState) => new Foresight(state, unit(state, 'a0'), true).statusWorth(unit(state, 'b0'), 'burn');
    expect(worth(old)).toBeGreaterThan(worth(fresh));
  });
  it('needs the family to stand', () => {
    const state = smoky();
    unit(state, 'a0').hp = 0;
    expect(inflict(scene(state), unit(state, 'b0'), 'burn', unit(state, 'a1'))).toBe(false);
    expect(unit(state, 'b0').status?.kind).toBe('poison');
  });
  it('goes on burning after a Flashpoint', () => {
    const { state, events } = act(smoky(), cast('kindlebrand'));
    expect(only(events, 'reaction')).toMatchObject([{ id: 'flashpoint' }]);
    expect(unit(state, 'b0').status?.kind).toBe('burn');
  });
  it('never lights smoke in its own camp', () => {
    const state = smoky();
    unit(state, 'a1').status = { kind: 'poison', turns: 3 };
    expect(inflict(scene(state), unit(state, 'a1'), 'burn', unit(state, 'b0'))).toBe(false);
  });
  it('drops the match a turn later, as fire', () => {
    const { state } = act(field('chimlet'), unleash('a0'));
    expect(only(until(state, 'b2').events, 'reaction')).toEqual([]);
    const { state: after, events } = until(state, 'a0');
    expect(only(events, 'move').find(({ name }) => name === 'Smoke Break')).toMatchObject({ unit: 'a0', element: 'ember', target: null });
    expect(only(events, 'reaction').map(({ id }) => id)).toEqual(['flashpoint', 'flashpoint', 'flashpoint']);
    expect(unit(after, 'b0').status?.kind).toBe('burn');
  });
});

describe('the mound', () => {
  it('takes the first trouble of each round, and grows a clover', () => {
    const state = field('capybarrow');
    const place = scene(state);
    expect(inflict(place, unit(state, 'a1'), 'poison', unit(state, 'b0'))).toBe(false);
    expect(stockOf(unit(state, 'a0'), 'clover')).toBe(1);
    expect(inflict(place, unit(state, 'a1'), 'poison', unit(state, 'b0'))).toBe(true);
    state.round += 1;
    runEffects({ scene: place, user: unit(state, 'b0'), target: unit(state, 'a2'), element: 'gale', boost: 1, name: '', dodged: false, skilled: false }, [{ kind: 'condition', id: 'atkDown', turns: 2, to: 'target' }]);
    expect(conditions(unit(state, 'a2'))).toEqual([]);
    expect(stockOf(unit(state, 'a0'), 'clover')).toBe(2);
  });
  it('leaves alone what the team does to itself, and all that is good', () => {
    const state = field('capybarrow');
    const place = scene(state);
    runEffects({ scene: place, user: unit(state, 'a1'), target: unit(state, 'a1'), element: 'gale', boost: 1, name: '', dodged: false, skilled: false },
      [{ kind: 'condition', id: 'spdDown', turns: 2, to: 'self' }, { kind: 'condition', id: 'atkUp', turns: 2, to: 'self' }]);
    expect(conditions(unit(state, 'a1'))).toEqual(['atkUp', 'spdDown']);
  });
  it('buries everything bad on a friend, one clover for each, and heals more for it', () => {
    const state = field('capybarrow');
    Object.assign(unit(state, 'a1'), { hp: 500, status: { kind: 'burn', turns: 3 } });
    wear(unit(state, 'a1'), condition('defDown', 0.3, 2, 'b0'), condition('withered', 0.5, 2, 'b0'));
    const { state: after, events } = use(state, 'capybarrow', 0, 'a1');
    expect(unit(after, 'a1')).toMatchObject({ status: null, conditions: [] });
    expect(stockOf(unit(after, 'a0'), 'clover')).toBe(3);
    const { share, perStack } = effectOf('capybarrow', 0, 'heal');
    expect(only(events, 'heal').find(({ unit: id }) => id === 'a1')!.amount).toBe(Math.round(unit(state, 'a1').maxHp * (share + 3 * perStack!.by)));
  });
  it('never grows past its limit', () => {
    const state = field('capybarrow');
    wear(unit(state, 'a0'), counted('clover', MOST_CLOVER));
    unit(state, 'a1').status = { kind: 'burn', turns: 3 };
    expect(stockOf(unit(use(state, 'capybarrow', 0, 'a1').state, 'a0'), 'clover')).toBe(MOST_CLOVER);
  });
});

describe('cold blood', () => {
  const ticks = (cold: boolean) => {
    const state = field('aspicle');
    unit(state, 'b0').status = cold ? { kind: 'chill', turns: 3 } : null;
    inflict(scene(state), unit(state, 'b0'), 'poison', unit(state, 'a1'));
    return { state, events: only(passRound(state).events, 'tick').filter(({ unit: id }) => id === 'b0') };
  };
  it('lets poison into a chilled foe, where it hurts twice a turn', () => {
    expect(ticks(true).state.units.find(({ id }) => id === 'b0')!.status).toMatchObject({ kind: 'poison', cold: true });
    expect(ticks(true).events).toHaveLength(2);
    expect(ticks(false).events).toHaveLength(1);
  });
  it('leaves other statuses where they are', () => {
    const state = field('aspicle');
    unit(state, 'b0').status = { kind: 'shock', turns: 3 };
    expect(inflict(scene(state), unit(state, 'b0'), 'poison', unit(state, 'a0'))).toBe(false);
  });
  it('hits slowed foes harder', () => {
    const state = field('aspicle');
    const [snake, foe] = [unit(state, 'a0'), unit(state, 'b0')];
    const plain = averageDamage(state, snake, foe, { element: 'frost', power: 1 });
    wear(foe, condition('spdDown', 0.3));
    expect(averageDamage(state, snake, foe, { element: 'frost', power: 1 })).toBeCloseTo(plain * (1 + rules('aspicle').dealsMore!.by), 5);
  });
  it('says so on its great breath: chilled, and poisoned in the same go', () => {
    const { state } = act(field('aspicle'), unleash('a0'));
    for (const id of ['b0', 'b1', 'b2']) expect(unit(state, id).status).toMatchObject({ kind: 'poison', cold: true });
  });
});

describe('what might have been', () => {
  const doomed = () => {
    const state = battle([fighter(lastOf('egretful'), { spd: 1 }), dummy(2), dummy(3)], [dummy(900), dummy(800)]);
    const mine = until(state, 'a2').state;
    return mine;
  };
  it('takes one fall back, once per battle', () => {
    let state = doomed();
    for (const id of ['a1', 'a2']) unit(state, id).hp = 1;
    state = battleOn(state);
    const back = unit(state, 'a1');
    expect(back.hp).toBe(Math.round(back.maxHp * rules('egretful').undoes!));
    expect(back.fainted).toBe(false);
    expect(unit(state, 'a2').fainted).toBe(true);
  });
  it('cannot save itself', () => {
    const state = battle([dummy(900)], [fighter(lastOf('egretful'), { spd: 1 }), dummy(2)]);
    unit(state, 'b0').hp = 1;
    expect(unit(act(state, attack('b0')).state, 'b0').fainted).toBe(true);
  });
  it('has the reflection of one teammate repeat its last skill', () => {
    const state = field('egretful');
    unit(state, 'a1').lastSkill = unit(state, 'a1').skills[0]!.id;
    unit(state, 'a2').lastSkill = unit(state, 'a2').skills[0]!.id;
    const { events } = use(state, 'egretful', 2, 'a1');
    expect(only(events, 'move').map(({ unit: id }) => id)).toEqual(['a0', 'a1']);
  });
  it('lays part of what the team lost on the foes', () => {
    const state = field('egretful');
    const { share } = ultimateEffect('egretful', 'repay');
    unit(state, 'a1').wounds = [[101, 900]];
    unit(state, 'a0').actedAt = 100;
    const repaid = only(act(state, unleash('a0')).events, 'damage').filter(({ source }) => source === 'link');
    expect(repaid.map(({ unit: id }) => id)).toEqual(['b0', 'b1', 'b2']);
    for (const { amount } of repaid) expect(amount).toBe(Math.round((900 * share) / 3));
  });
  it('has nothing to repay after a quiet round', () => {
    expect(only(act(field('egretful'), unleash('a0')).events, 'damage')).toEqual([]);
  });
});
// Both foes of a two on three fell somebody
function battleOn(start: BattleState): BattleState {
  const place = { state: start, events: [] };
  for (const [by, target] of [['b0', 'a1'], ['b1', 'a2']] as const) {
    const user = unit(start, by);
    runEffects({ scene: place, user, target: unit(start, target), element: elementOf(user), boost: 1, name: '', dodged: false, skilled: false }, [{ kind: 'hit', power: 3 }]);
  }
  return act(start, defend).state;
}

describe('sleeping through it', () => {
  const { less, heals, keeps } = rules('hibernaut').soundSleep!;
  const asleep = (foes = [dummy(3), dummy(2), dummy(1)]) => use(field('hibernaut', {}, foes), 'hibernaut', 0, 'a0').state;
  it('draws the foes, takes less, and no hit wakes it', () => {
    const state = asleep();
    const bear = unit(state, 'a0');
    expect(bear).toMatchObject({ taunting: true, status: { kind: 'sleep' } });
    const lying = averageDamage(state, unit(state, 'b0'), bear, { element: 'gale', power: 1 });
    bear.status = null;
    expect(averageDamage(state, unit(state, 'b0'), bear, { element: 'gale', power: 1 })).toBeCloseTo(lying / (1 - less), 4);
    const struck = act(until(asleep(), 'b0').state, attack('a0')).state;
    expect(unit(struck, 'a0').status?.kind).toBe('sleep');
  });
  it('is up for its own turn, healed, and its next hit carries what it slept through', () => {
    let state = until(asleep(), 'b0').state;
    unit(state, 'a0').hp = 1000;
    const { state: struck, events } = act(state, attack('a0'));
    const [blow] = hitsOn(events, 'a0');
    expect(unit(struck, 'a0').next?.carries).toBe(Math.round(blow!.amount * keeps));
    const woken = until(struck, 'a0');
    state = woken.state;
    const bear = unit(state, 'a0');
    expect(bear.status).toBeNull();
    expect(only(woken.events, 'skip')).toEqual([]);
    expect(only(woken.events, 'heal').find(({ unit: id }) => id === 'a0')!.amount).toBe(Math.round(bear.maxHp * heals));
    expect(battleView(state, 0, { id: '', mode: 'normal', version: 1, rewards: null, islandId: null }).units[0]!.effects.nextHit).toContain(`${bear.next!.carries} damage on top`);
    const [carried, plain] = [unit(act(state, attack('b0')).state, 'b0').hp, (() => { const bare = structuredClone(state); unit(bare, 'a0').next = null; return unit(act(bare, attack('b0')).state, 'b0').hp; })()];
    expect(plain - carried).toBeGreaterThan(bear.next!.carries! * 0.9);
  });
  it('only gains from a foe that sings it to sleep', () => {
    const state = battle([dummy(900), dummy(800)], [fighter(lastOf('hibernaut'), { spd: 1 })]);
    inflict(scene(state), unit(state, 'b0'), 'sleep', unit(state, 'a0'));
    expect(new Foresight(state, unit(state, 'a0'), true).statusWorth({ ...unit(state, 'b0'), status: null }, 'sleep')).toBeLessThan(0);
    expect(only(until(state, 'b0').events, 'skip')).toEqual([]);
  });
  it('wakes with a start from lumen, and loses what it dreamed when its Guard breaks', () => {
    const state = until(asleep([dummy(3, { elements: ['lumen'] }), dummy(2), dummy(1)]), 'b0').state;
    const { state: after, events } = act(state, attack('a0'));
    expect(only(events, 'reaction')).toMatchObject([{ id: 'rudeAwakening' }]);
    expect(unit(after, 'a0').status).toBeNull();
    const broken = until(asleep(), 'b0').state;
    Object.assign(unit(broken, 'a0'), { guard: 1, next: { power: 0, crit: false, guard: 0, hits: 0, carries: 50 } });
    runEffects({ scene: scene(broken), user: unit(broken, 'b0'), target: unit(broken, 'a0'), element: 'gale', boost: 1, name: '', dodged: false, skilled: false }, [{ kind: 'chip', guard: 1 }]);
    expect(unit(broken, 'a0')).toMatchObject({ broken: true, next: null });
  });
});

describe('bedtime', () => {
  it('heals when the blanket comes off', () => {
    const state = field('chinchillow');
    unit(state, 'a1').hp = 500;
    const tucked = use(state, 'chinchillow', 0, 'a1');
    expect(conditions(unit(tucked.state, 'a1'))).toContain('tucked');
    expect(unit(tucked.state, 'a1').hp).toBe(500);
    const { amount } = effectOf('chinchillow', 0, 'condition');
    expect(unit(until(tucked.state, 'b0').state, 'a1').hp).toBe(500 + Math.round(unit(state, 'a1').maxHp * amount!));
  });
  it('puts a chilled foe to sleep, and chills any other', () => {
    const state = field('chinchillow');
    unit(state, 'b0').status = { kind: 'chill', turns: 3 };
    expect(unit(use(state, 'chinchillow', 2, 'b0').state, 'b0').status?.kind).toBe('sleep');
    expect(unit(use(state, 'chinchillow', 2, 'b1').state, 'b1').status?.kind).toBe('chill');
  });
  it('cannot send the same foe to sleep over and over', () => {
    const state = field('chinchillow');
    Object.assign(unit(state, 'b0'), { status: { kind: 'chill', turns: 3 }, sleepWard: 3 });
    expect(inflict(scene(state), unit(state, 'b0'), 'sleep', unit(state, 'a1'))).toBe(false);
    expect(unit(use(state, 'chinchillow', 2, 'b0').state, 'b0').status?.kind).toBe('chill');
  });
  it('lets sleep take the place of a chill for the whole team', () => {
    const state = field('chinchillow');
    unit(state, 'b0').status = { kind: 'chill', turns: 3 };
    expect(inflict(scene(state), unit(state, 'b0'), 'sleep', unit(state, 'a1'))).toBe(true);
  });
});

describe('the wire', () => {
  const { wire } = rules('stingalong');
  const struck = (status: Unit['status']) => {
    const state = battle([dummy(900), dummy(800)], [fighter(lastOf('stingalong'), { spd: 1 })]);
    unit(state, 'a1').status = status;
    return act(state, attack('b0'));
  };
  it('runs a share of each hit into a shocked or poisoned foe', () => {
    for (const kind of ['shock', 'poison'] as const) {
      const { events } = struck({ kind, turns: 3 });
      const [own, passed] = [hitsOn(events, 'b0')[0]!, hitsOn(events, 'a1')[0]!];
      expect(passed).toMatchObject({ source: 'link', by: 'b0' });
      expect(passed.amount).toBe(Math.round((own.amount / (1 - wire!)) * wire!));
      expect(own.amount).toBeLessThan(hitsOn(struck(null).events, 'b0')[0]!.amount);
    }
  });
  it('goes nowhere without one', () => {
    for (const status of [null, { kind: 'burn', turns: 3 } as const]) expect(hitsOn(struck(status).events, 'a1')).toEqual([]);
  });
});

describe('long sight', () => {
  it('acts last in the first round, and in its own place after that', () => {
    const state = battle([fighter(lastOf('monocalf'), { spd: 900 }), dummy(5)], [dummy(3)]);
    expect(state.order).toEqual(['a1', 'b0', 'a0']);
    expect(passRound(state).state.order[0]).toBe('a0');
  });
  it('never misses whom it Marked, and hits harder from the next round on', () => {
    const state = field('monocalf');
    const { state: marked } = use(state, 'monocalf', 0);
    const [leopard, foe] = [unit(marked, 'a0'), unit(marked, 'b0')];
    wear(foe, condition('evasion', 0.7));
    expect(slipChance(leopard, foe)).toBe(0);
    expect(slipChance(unit(marked, 'a1'), foe)).toBeCloseTo(0.7);
    const now = averageDamage(marked, leopard, foe, { element: 'gale', power: 1 });
    marked.round += 1;
    expect(averageDamage(marked, leopard, foe, { element: 'gale', power: 1 })).toBeCloseTo(now * (1 + rules('monocalf').watches!), 5);
  });
  it('keeps its eye on a foe that somebody else Marks again', () => {
    const { state } = use(field('monocalf'), 'monocalf', 0);
    runEffects({ scene: scene(state), user: unit(state, 'a1'), target: unit(state, 'b0'), element: 'gale', boost: 1, name: '', dodged: false, skilled: false }, [{ kind: 'condition', id: 'marked', turns: 2, to: 'target' }]);
    expect(unit(state, 'b0').conditions.find(({ id }) => id === 'marked')!.watch).toEqual({ by: 'a0', round: 1 });
  });
  it('lands its shot a turn later, through a barrier', () => {
    const { state } = use(field('monocalf'), 'monocalf', 2);
    Object.assign(unit(state, 'b0'), { barrier: 5000, barrierRound: 9 });
    const { events } = until(passRound(state).state, 'a0');
    const all = [...passRound(state).events, ...events];
    expect(hitsOn(all, 'b0')).toMatchObject([{ absorbed: 0, by: 'a0' }]);
  });
});

describe('a tune', () => {
  const { by, upTo } = rules('dragonflute').tune!;
  it('goes a note higher with each hit, on any foe, and is heard only once', () => {
    const { state, events } = use(field('dragonflute'), 'dragonflute', 0);
    expect(stockOf(unit(state, 'a0'), 'tune')).toBe(3);
    expect(only(events, 'condition').filter(({ id }) => id === 'tune')).toHaveLength(1);
    const flute = unit(state, 'a0');
    const played = averageDamage(state, flute, unit(state, 'b1'), { element: 'gale', power: 1 });
    flute.conditions = [];
    expect(played).toBeCloseTo(averageDamage(state, flute, unit(state, 'b1'), { element: 'gale', power: 1 }) * (1 + 3 * by), 5);
  });
  it('has a last note', () => {
    let state = field('dragonflute');
    for (let turn = 0; turn < 5; turn++) state = until((turn % 2 ? act(state, attack('b0')) : use(state, 'dragonflute', 0)).state, 'a0').state;
    expect(stockOf(unit(state, 'a0'), 'tune')).toBe(upTo);
  });
  it('carries on into the next turn until somebody hits it', () => {
    const { state } = use(field('dragonflute'), 'dragonflute', 0);
    expect(stockOf(unit(until(state, 'b1').state, 'a0'), 'tune')).toBe(3);
    const hit = act(until(state, 'b0').state, attack('a0')).state;
    expect(stockOf(unit(hit, 'a0'), 'tune')).toBe(0);
    const spared = act(until(state, 'b0').state, attack('a1')).state;
    expect(stockOf(unit(spared, 'a0'), 'tune')).toBe(3);
  });
  it('stops when its player loses a turn', () => {
    const { state } = use(field('dragonflute'), 'dragonflute', 0);
    unit(state, 'a0').status = { kind: 'sleep', turns: 2 };
    expect(stockOf(unit(passRound(passRound(state).state).state, 'a0'), 'tune')).toBe(0);
  });
});

describe('fetch', () => {
  it('has a friend act next, sure of a critical hit, while the star lands on a foe', () => {
    const { state, events } = use(field('astrolabrador'), 'astrolabrador', 0, 'a2');
    expect(state.order[state.turn]).toBe('a2');
    expect(unit(state, 'a2').next).toMatchObject({ crit: true });
    expect(only(events, 'damage')).toHaveLength(1);
    expect(only(act(state, attack('b0')).events, 'damage')[0]).toMatchObject({ crit: true });
  });
  it('warns whoever the foes are after, at the start of each round', () => {
    const state = battle([fighter(lastOf('astrolabrador'), { spd: 900 }), dummy(800), dummy(700)], [dummy(3), dummy(2)], { ai: 'elite' });
    unit(state, 'a2').hp = 400;
    const { events } = passRound(state);
    const [, warned] = events.slice(events.findIndex((event) => event.t === 'round')).filter(({ t }) => t === 'trait' || t === 'barrier');
    expect(warned).toMatchObject({ t: 'barrier', by: 'a0' });
  });
  it('warns the weakest where nobody shows a plan', () => {
    const state = field('astrolabrador');
    unit(state, 'a1').hp = 300;
    const { events } = passRound(state);
    expect(only(events, 'barrier').filter(({ by, unit: id }) => by === 'a0' && id !== 'a0')).toMatchObject([{ unit: 'a1' }]);
  });
});

describe('two left boots', () => {
  const { clumsy } = rules('waddlet');
  const mishapsIn = (state: BattleState) => unit(state, 'a0').mishap;
  it('has something go wrong with every hit, all of it sooner or later, never the same twice', () => {
    const seen = new Set<number>();
    for (const seed of SEEDS) {
      let state = again(field('waddlet'), seed);
      let last: number | undefined;
      for (let turn = 0; turn < 4; turn++) {
        state = act(state, attack('b0')).state;
        expect(mishapsIn(state)).not.toBe(last);
        last = mishapsIn(state);
        seen.add(last!);
        state = until(state, 'a0').state;
      }
    }
    expect([...seen].sort()).toEqual(clumsy!.map((_, i) => i));
  });
  it('is the same accident for the same seed', () => {
    const play = () => act(again(field('waddlet'), 77), attack('b0')).events;
    expect(play()).toEqual(play());
  });
  it('lands on another foe, or on the same one when nobody else is left', () => {
    const only1 = field('waddlet', {}, [dummy(3)]);
    const stray = clumsy!.find(({ kind }) => kind === 'volley')!;
    const at = (state: BattleState) => {
      const place = scene(state);
      runEffects({ scene: place, user: unit(state, 'a0'), target: unit(state, 'b0'), element: 'tide', boost: 1, name: '', dodged: false, skilled: true }, [stray]);
      return only(place.events, 'damage').map(({ unit: id }) => id);
    };
    for (const seed of SEEDS) expect(at(again(field('waddlet'), seed))).not.toContain('b0');
    expect(at(only1)).toEqual(['b0']);
  });
  it('does nothing when the hit was slipped', () => {
    const state = field('waddlet');
    wear(unit(state, 'b0'), condition('evasion', 1));
    for (const seed of SEEDS) {
      const { state: after, events } = act(again(state, seed), attack('b0'));
      if (only(events, 'miss').length) expect(mishapsIn(after)).toBeUndefined();
    }
  });
});

describe('the battery', () => {
  const { each, upTo } = rules('jouley').hoards!;
  it('keeps what a full bar cannot hold, up to its limit', () => {
    const state = field('jouley');
    unit(state, 'a0').conditions = [];
    addMomentum(scene(state), 0, 12);
    expect(state.momentum[0]).toBe(100);
    expect(stockOf(unit(state, 'a0'), 'battery')).toBe(12);
    addMomentum(scene(state), 0, 90);
    expect(stockOf(unit(state, 'a0'), 'battery')).toBe(upTo);
  });
  it('fills a little each turn', () => {
    const state = passRound(field('jouley')).state;
    expect(stockOf(unit(until(state, 'a0').state, 'a0'), 'battery')).toBeGreaterThanOrEqual(2 * each);
  });
  it('gives all of it back after an ultimate of anybody, once', () => {
    const state = field('jouley');
    unit(state, 'a0').conditions = [counted('battery', 40)];
    const mine = until(state, 'a1').state;
    mine.momentum[0] = 100;
    const kept = stockOf(unit(mine, 'a0'), 'battery');
    const { state: after } = act(mine, unleash('b0'));
    expect(after.momentum[0]).toBeGreaterThanOrEqual(kept);
    expect(stockOf(unit(after, 'a0'), 'battery')).toBe(0);
  });
  it('never pays for two ultimates in a row', () => {
    const { state } = act(field('jouley'), unleash('a0'));
    expect(state.momentum[0]).toBeLessThan(100);
  });
  it('is emptied into the bar by Square Up', () => {
    const state = field('jouley');
    state.momentum[0] = 20;
    unit(state, 'a0').conditions = [counted('battery', 30)];
    const { state: after } = use(state, 'jouley', 2, 'a0');
    expect(after.momentum[0]).toBe(50);
  });
});

describe('what somebody keeps', () => {
  it('is told to the browser as a number', () => {
    const state = field('jouley');
    unit(state, 'a0').conditions = [counted('battery', 30), condition('atkUp', 0.3)];
    const { conditions: told } = battleView(state, 0, { id: '', mode: 'normal', version: 1, rewards: null, islandId: null }).units[0]!;
    expect(told[0]).toMatchObject({ id: 'battery', stock: 30, description: 'Holds 30 Momentum for later' });
    expect(told[1]).not.toHaveProperty('stock');
  });
});

describe('kept lamps', () => {
  const { by, stars } = rules('nyumbra').darkens!;
  const starry = (stock: number) => {
    const state = field('nyumbra');
    if (stock) wear(unit(state, 'a0'), counted('echoes', stock));
    return state;
  };
  it('darken the field for everybody on the team', () => {
    const worth = (stock: number, id: string) => { const state = starry(stock); return averageDamage(state, unit(state, 'b0'), unit(state, id), { element: 'gale', power: 1 }); };
    for (const id of ['a0', 'a1']) {
      expect(worth(3, id)).toBeCloseTo(worth(0, id) * (1 - 3 * by), 5);
      expect(worth(9, id)).toBeCloseTo(worth(0, id) * (1 - stars * by), 5);
    }
  });
  it('are five at most, and a full night still swallows', () => {
    const state = starry(stars);
    unit(state, 'a1').status = { kind: 'burn', turns: 3 };
    const { state: after } = use(state, 'nyumbra', 0, 'a1');
    expect(unit(after, 'a1').status).toBeNull();
    expect(stockOf(unit(after, 'a0'), 'echoes')).toBe(stars);
  });
  it('hand a buff of a foe on to the weakest friend', () => {
    const state = starry(0);
    wear(unit(state, 'b1'), condition('atkUp', 0.3, 3, 'b1'));
    unit(state, 'a2').hp = 200;
    const { state: after } = use(state, 'nyumbra', 0, 'b1');
    expect(conditions(unit(after, 'b1'))).toEqual([]);
    expect(conditions(unit(after, 'a2'))).toEqual(['atkUp']);
    expect(stockOf(unit(after, 'a0'), 'echoes')).toBe(1);
  });
  it('all go out with the last one', () => {
    expect(stockOf(unit(use(starry(4), 'nyumbra', 2, 'a0').state, 'a0'), 'echoes')).toBe(0);
  });
});

describe('closing time', () => {
  const closed = () => act(field('nyumbra'), unleash('a0')).state;
  it('lets no foe gain anything good, and says so', () => {
    const state = closed();
    const place = scene(state);
    const foe = unit(state, 'b0');
    foe.hp = 500;
    expect(conditions(foe)).toEqual(['closed']);
    heal(place, foe, 300);
    raiseBarrier(place, foe, 300);
    runEffects({ scene: place, user: foe, target: foe, element: 'gale', boost: 1, name: '', dodged: false, skilled: false }, [{ kind: 'condition', id: 'atkUp', turns: 2, to: 'self' }]);
    expect(foe).toMatchObject({ hp: 500, barrier: 0 });
    expect(conditions(foe)).toEqual(['closed']);
    expect(place.events).toEqual([]);
  });
  it('still lets in what is bad', () => {
    const state = closed();
    expect(inflict(scene(state), unit(state, 'b0'), 'burn', unit(state, 'a0'))).toBe(true);
  });
  it('opens again on its next turn, or when it falls', () => {
    expect(conditions(unit(until(passRound(closed()).state, 'a0').state, 'b0'))).toEqual([]);
    const state = closed();
    unit(state, 'a0').hp = 0;
    expect(conditions(unit(act(state, defend).state, 'b0'))).toEqual([]);
  });
  it('tells the AI not to bother with a shield', () => {
    const state = closed();
    const foe = unit(state, 'b0');
    const plan = { state, user: foe, target: foe, element: 'gale' as const, boost: 1, sight: new Foresight(state, foe, true), skilled: true };
    expect(judge(plan, [{ kind: 'barrier', scale: 3, to: 'self' }, { kind: 'heal', share: 0.5, to: 'self' }, { kind: 'condition', id: 'atkUp', turns: 2, to: 'self' }]).score).toBe(0);
    expect(foesOf(state, foe)).toHaveLength(3);
  });
});

describe('what a crew can build on', () => {
  it.each([['chimlet', 'poison'], ['aspicle', 'chill'], ['chinchillow', 'chill'], ['stingalong', 'shock'], ['stingalong', 'poison'], ['monocalf', 'marked']] as [KitId, Cue][])('%s makes use of %s', (kit, cue) => {
    expect(likes(cue, rules(kit))).toBe(true);
    expect(likes('burn', rules(kit))).toBe(false);
  });
  it('is found by what it does', () => {
    expect(giftsOf(lastOf('capybarrow')).talents).toContain('cures');
    expect(giftsOf(lastOf('jouley')).talents).toContain('momentum');
    expect(giftsOf(lastOf('chinchillow')).talents).toEqual(expect.arrayContaining(['heals', 'shields', 'sleep']));
  });
});

describe('what mastery adds', () => {
  const kits = Object.keys(ARRIVAL_KITS) as (keyof typeof ARRIVAL_KITS)[];
  const abilities = kits.flatMap((kit) => [firstOf(kit), lastOf(kit)].flatMap((species) => { const [knack, , signature] = skillsFor(species); return [knack, signature]; }));
  it('is ready for every new knack and signature, and for nothing else', () => {
    expect(Object.keys(ARRIVAL_MASTERIES).sort()).toEqual([...new Set(abilities.map(({ id }) => id))].sort());
    expect(new Set(Object.values(ARRIVAL_MASTERIES).map(({ name }) => name)).size).toBe(28);
  });
  it.each(abilities.map((ability) => [ability.id, ability] as const))('%s changes, and its words are true', (id, { effects, cooldown }) => {
    const { text, add = [], change, sooner } = ARRIVAL_MASTERIES[id]!;
    const better = [...(change ? change(effects) : effects), ...add];
    if (sooner) expect(sooner).toBeLessThan(cooldown);
    else expect(better).not.toEqual(effects);
    expect(text).not.toMatch(/\u2014|\.$/);
    expect(text.length).toBeLessThan(70);
    if (add.length) checkWords(text, add);
    for (const { text: line } of explain(better)) expect(line.length).toBeLessThan(150);
  });
});
