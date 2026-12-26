import type { BattleEvent, QuirkId } from '@hollowtide/contracts';
import { describe, expect, it } from 'vitest';
import { ISLANDS } from '../../src/content/islands.js';
import { BODYGUARD, COPYCAT, COWARD, HOARDER, HOTHEAD, QUIRK_IDS, QUIRKS, RINGLEADER } from '../../src/content/quirks.js';
import { optionsFor, planFor } from '../../src/engine/ai.js';
import { expectedDamage } from '../../src/engine/damage.js';
import { buildEnemies } from '../../src/engine/enemies.js';
import { forecastFor } from '../../src/engine/forecast.js';
import { withQuirks } from '../../src/engine/quirks/assign.js';
import type { BattleState, UnitSetup } from '../../src/engine/types.js';
import { battleView } from '../../src/engine/view.js';
import { floorFoes, floorPlan } from '../../src/modules/tower/floors.js';
import { act, attack, battle, cast, defend, dummy, fighter, hitsOn, lastOf, only, passRound, slotOf, unit, until } from './combat-kit.js';

const card = { id: 'x', mode: 'normal' as const, version: 0, rewards: null, islandId: null };
const deeds = (events: BattleEvent[]) => only(events, 'quirk').map(({ deed }) => deed);
const foe = (quirk?: QuirkId, over: Partial<UnitSetup> = {}, spd = 1) => dummy(spd, { ...(quirk && { quirk }), ...over });
const hero = (over: Parameters<typeof fighter>[1] = {}) => fighter('Slagmaw', { elements: ['spark'], spd: 200, ...over });
// One more hit of the right element and it breaks
const crack = (state: BattleState, id = 'b0') => { Object.assign(unit(state, id), { guard: 1, barrier: 0 }); };
const blow = (state: BattleState, from: string, to: string) =>
  expectedDamage(state, unit(state, from), unit(state, to), { element: 'gale', power: 1 });

describe('every habit', () => {
  it('says what it does and what helps', () => {
    for (const id of QUIRK_IDS) {
      const { name, text, answer } = QUIRKS[id];
      expect(name.length).toBeLessThanOrEqual(12);
      for (const line of [text, answer]) {
        expect(line).not.toMatch(/[\u2014]|\.$/);
        expect(line.length).toBeLessThan(110);
      }
    }
  });
});

describe('a Ringleader', () => {
  const crew = () => battle([hero(), hero()], [foe('ringleader'), foe(), foe()]);
  it('makes the others hit harder, not itself', () => {
    const state = crew();
    const plain = battle([hero(), hero()], [foe(), foe(), foe()]);
    expect(blow(state, 'b1', 'a0') / blow(plain, 'b1', 'a0')).toBeCloseTo(1 + RINGLEADER.louder);
    expect(blow(state, 'b0', 'a0')).toBeCloseTo(blow(plain, 'b0', 'a0'));
  });
  it.each(['broken', 'asleep', 'felled'] as const)('is not heard while %s', (way) => {
    const state = crew();
    const leader = unit(state, 'b0');
    const loud = blow(state, 'b1', 'a0');
    if (way === 'broken') leader.broken = true;
    if (way === 'asleep') leader.status = { ...leader.status!, kind: 'sleep', turns: 2 };
    if (way === 'felled') leader.hp = 0;
    expect(loud / blow(state, 'b1', 'a0')).toBeCloseTo(1 + RINGLEADER.louder);
  });
  it('says so when its Guard breaks', () => {
    const state = crew();
    crack(state);
    const { events } = act(state, attack('b0'));
    expect(deeds(events)).toContain('silenced');
  });
});

describe('a Bodyguard', () => {
  const crew = () => battle([hero(), hero()], [foe(), foe('bodyguard')]);
  it('takes the first blow meant for somebody else, and no second', () => {
    const first = act(crew(), attack('b0'));
    expect(hitsOn(first.events, 'b1').length).toBeGreaterThan(0);
    expect(hitsOn(first.events, 'b0')).toHaveLength(0);
    expect(only(first.events, 'quirk')[0]).toMatchObject({ unit: 'b1', deed: 'steps', other: 'b0' });
    const second = act(first.state, attack('b0'));
    expect(hitsOn(second.events, 'b0').length).toBeGreaterThan(0);
    expect(deeds(second.events)).not.toContain('steps');
  });
  it('is off balance afterwards, until the round ends', () => {
    const start = crew();
    const steady = blow(start, 'a0', 'b1');
    const { state } = act(start, attack('b0'));
    expect(blow(state, 'a1', 'b1') / steady).toBeCloseTo(1 + BODYGUARD.open);
    const { state: next } = passRound(state);
    expect(blow(next, 'a0', 'b1')).toBeCloseTo(steady);
  });
  it('needs a round to catch its breath', () => {
    const { state } = act(crew(), attack('b0'));
    const { state: tired } = passRound(state);
    expect(deeds(act(tired, attack('b0')).events)).not.toContain('steps');
    expect(deeds(act(passRound(tired).state, attack('b0')).events)).toContain('steps');
  });
  it('stays put when it is the one aimed at, or Broken', () => {
    const { state, events } = act(crew(), attack('b1'));
    expect(deeds(events)).not.toContain('steps');
    unit(state, 'b1').broken = true;
    expect(deeds(act(state, attack('b0')).events)).not.toContain('steps');
  });
  it('is no surprise: the forecast knows', () => {
    const state = crew();
    unit(state, 'b1').def *= 3;
    const { damage } = forecastFor(state, unit(state, 'a0')).find(({ action, target }) => action === 'attack' && target === 'b0')!;
    const open = battle([hero(), hero()], [foe(), foe()]);
    const plain = forecastFor(open, unit(open, 'a0')).find(({ action, target }) => action === 'attack' && target === 'b0')!;
    expect(damage).toBeLessThan(plain.damage);
  });
});

describe('a Hothead', () => {
  it('hits harder for every round without a hit, up to a point', () => {
    let state = battle([hero()], [foe('hothead')]);
    const calm = blow(state, 'b0', 'a0');
    const rates: number[] = [];
    for (let i = 0; i < 5; i++) { state = passRound(state).state; rates.push(Math.round((blow(state, 'b0', 'a0') / calm) * 100) / 100); }
    const most = 1 + HOTHEAD.each * HOTHEAD.most;
    expect(rates.at(-1)).toBeCloseTo(most);
    expect(rates[0]).toBeGreaterThan(1);
    expect(Math.max(...rates)).toBeCloseTo(most);
  });
  it('cools down when anything hits it', () => {
    let state = battle([hero()], [foe('hothead')]);
    for (let i = 0; i < 3; i++) state = passRound(state).state;
    expect(unit(state, 'b0').quirk!.count).toBeGreaterThan(0);
    const { state: after, events } = act(until(state, 'a0').state, attack('b0'));
    expect(deeds(events)).toContain('cools');
    expect(unit(after, 'b0').quirk!.count).toBe(0);
    expect(passRound(after).state.units.find(({ id }) => id === 'b0')!.quirk!.count).toBe(0);
  });
});

describe('a Coward', () => {
  const hurt = (over: Partial<UnitSetup> = {}) => {
    const { state } = passRound(passRound(battle([hero()], [foe('coward', over), foe()], { ai: 'elite' })).state);
    unit(state, 'b0').hp = Math.round(unit(state, 'b0').maxHp * (COWARD.below - 0.05));
    return state;
  };
  it('plans to run, runs behind the others and patches itself up', () => {
    const state = hurt();
    expect(planFor(state, unit(state, 'b0'), 'elite').action.type).toBe('flee');
    const before = unit(state, 'b0').hp;
    const { state: after, events } = passRound(state);
    expect(deeds(events)).toContain('runs');
    const runner = unit(after, 'b0');
    expect(runner.hidden).toBe(true);
    expect(runner.hp - before).toBeCloseTo(runner.maxHp * COWARD.heals, -1);
  });
  it('shows the way out as soon as it looks for one', () => {
    const { state } = passRound(passRound(battle([hero()], [foe('coward'), foe()], { ai: 'elite' })).state);
    const signOf = () => battleView(state, 0, card).units.find(({ id }) => id === 'b0')!;
    expect(signOf().intent!.label).not.toBe('Run and hide');
    unit(state, 'b0').hp = 1;
    expect(signOf()).toMatchObject({ intent: { label: 'Run and hide', targetId: null, danger: 'low' }, quirk: { now: 'Looking for a way out' } });
  });
  it('cannot run while Broken, alone, or right after it ran', () => {
    const broken = hurt();
    unit(broken, 'b0').broken = true;
    const alone = hurt();
    unit(alone, 'b1').hp = 0;
    const tired = hurt();
    unit(tired, 'b0').quirk!.round = tired.round - 1;
    for (const state of [broken, alone, tired]) expect(planFor(state, unit(state, 'b0'), 'elite').action.type).not.toBe('flee');
  });
});

describe('a Hoarder', () => {
  it('saves every round and throws it all in', () => {
    let state = battle([hero()], [foe('hoarder')]);
    const seen: string[] = [];
    for (let i = 0; i < HOARDER.bursts / HOARDER.each; i++) { const step = passRound(state); state = step.state; seen.push(...deeds(step.events)); }
    expect(seen).toContain('saves');
    expect(seen).toContain('spends');
    expect(state.momentum[1]).toBeGreaterThanOrEqual(HOARDER.bursts);
  });
  it.each(['break', 'fall'] as const)('leaves its savings to you when you make it %s', (way) => {
    let { state } = passRound(battle([hero()], [foe('hoarder'), foe()]));
    const saved = unit(state, 'b0').quirk!.count;
    expect(saved).toBe(HOARDER.each * 2);
    state = until(state, 'a0').state;
    if (way === 'break') crack(state);
    else Object.assign(unit(state, 'b0'), { hp: 1, barrier: 0 });
    const before = state.momentum[0];
    const { state: after, events } = act(state, attack('b0'));
    expect(deeds(events)).toContain('spills');
    expect(after.momentum[0] - before).toBeGreaterThanOrEqual(saved);
    expect(unit(after, 'b0').quirk!.count).toBe(0);
  });
});

describe('a Copycat', () => {
  const crew = () => battle([hero({ spd: 150 }), fighter(lastOf('cinderkid'), { spd: 200 })], [foe('copycat')]);
  const { id: spell, name } = slotOf(lastOf('cinderkid'), 1);
  it('repeats the last skill it heard, against whoever used it, only smaller', () => {
    const start = crew();
    // The other one is out of the way
    unit(start, 'a0').status = { kind: 'sleep', turns: 3 };
    const { state, events } = act(act(start, cast(spell)).state, defend);
    const told = events.filter(({ t }) => t === 'quirk' || t === 'move');
    expect(told.at(-2)).toMatchObject({ unit: 'b0', deed: 'copies', text: `Repeats ${name}`, other: 'a1' });
    expect(told.at(-1)).toMatchObject({ t: 'move', unit: 'b0', id: spell });
    const harm = (id: string) => hitsOn(events, id).reduce((sum, { amount }) => sum + amount, 0);
    expect(harm('a1')).toBeGreaterThan(0);
    expect(unit(state, 'b0').quirk!.heard).toBeNull();
  });
  it('has nothing to repeat after a Guard or an Attack', () => {
    const start = crew();
    const { state } = act(start, cast(spell));
    expect(battleView(state, 0, card).units.find(({ id }) => id === 'b0')!.quirk!.now).toContain(name);
    for (const quiet of [defend, attack('b0')]) expect(deeds(act(act(state, quiet).state, defend).events)).not.toContain('copies');
    expect(COPYCAT.share).toBeLessThan(1);
  });
});

describe('who gets a habit', () => {
  const team = (level: number) => Array.from({ length: 3 }, () => ({ level, tier: 4 as const }));
  const arena = (level: number, mode: 'normal' | 'highStakes' = 'normal') =>
    Array.from({ length: 200 }, (_, seed) => buildEnemies({ rng: seed * 7919 + 1 }, mode, team(level)).flatMap(({ quirk }) => quirk ?? []));
  it('nobody in the arena before level 6, more kinds later, never more than two', () => {
    expect(arena(4).flat()).toHaveLength(0);
    const early = new Set(arena(9).flat());
    const late = new Set(arena(50).flat());
    expect([...early].sort()).toEqual(['hothead', 'ringleader']);
    expect([...late].sort()).toEqual([...QUIRK_IDS].sort());
    for (const each of arena(60, 'highStakes')) expect(each.length).toBeGreaterThan(0);
    for (const each of arena(60)) expect(each.length).toBeLessThanOrEqual(2);
    for (const each of arena(20, 'highStakes')) expect(each).toHaveLength(1);
  });
  it('none on the first steps of the islands, none beside a Warden', () => {
    const fights = ISLANDS.flatMap(({ nodes }) => nodes.filter(({ fight }) => fight));
    for (const { fight } of fights.slice(0, 3)) expect(fight!.quirks).toBeUndefined();
    for (const { fight } of fights.filter(({ fight: own }) => own!.boss)) expect(fight!.quirks).toBeUndefined();
    const met = new Set(fights.flatMap(({ fight }) => fight!.quirks ?? []));
    expect([...met].sort()).toEqual([...QUIRK_IDS].sort());
    for (const { fight } of fights) for (const id of fight!.quirks ?? []) expect(QUIRKS[id].from).toBeLessThanOrEqual(fight!.level);
  });
  it('the Spire promises exactly what it sends', () => {
    for (let floor = 1; floor <= 60; floor++) {
      const plan = floorPlan('2026-w52', floor);
      const sent = floorFoes('2026-w52', plan).flatMap(({ quirk }) => quirk ?? []);
      expect(sent.sort()).toEqual([...plan.quirks].sort());
      if (floor < 4 || plan.kind === 'boss') expect(plan.quirks).toHaveLength(0);
      else expect(plan.quirks).toHaveLength(plan.kind === 'elite' && plan.level >= 26 ? 2 : 1);
    }
  });
  it('goes to the one it suits, and to nobody who stands alone', () => {
    const tank = foe(undefined, { role: 'Tanker' });
    const [first, second] = withQuirks({ rng: 3 }, [foe(), tank], ['bodyguard']);
    expect(first!.quirk).toBeUndefined();
    expect(second!.quirk).toBe('bodyguard');
    expect(withQuirks({ rng: 3 }, [tank], ['bodyguard'])[0]!.quirk).toBeUndefined();
  });
});

describe('whoever plans ahead reads the plate', () => {
  const worth = (state: BattleState, target: string) => optionsFor(state, unit(state, 'a0'), 'elite').find(({ action }) => action.type === 'attack' && action.target === target)!.score;
  it('somebody wise touches a hot Hothead rather than its calm twin', () => {
    const state = battle([hero()], [foe('hothead'), foe()]);
    unit(state, 'b0').quirk!.count = HOTHEAD.most;
    expect(worth(state, 'b0')).toBeGreaterThan(worth(state, 'b1'));
  });
  it('somebody wise goes for the Ringleader', () => {
    const state = battle([hero()], [foe(), foe('ringleader'), foe()]);
    expect(worth(state, 'b1')).toBeGreaterThan(worth(state, 'b0'));
  });
  it('a full Hoarder is worth breaking', () => {
    const state = battle([hero()], [foe('hoarder'), foe()]);
    for (const id of ['b0', 'b1']) crack(state, id);
    unit(state, 'b0').quirk!.count = HOARDER.each * 2;
    expect(worth(state, 'b0')).toBeGreaterThan(worth(state, 'b1') * 1.1);
  });
  it('a skill just before a Copycat costs something', () => {
    const score = (quirk?: QuirkId) => {
      const state = battle([fighter(lastOf('cinderkid'), { spd: 200 })], [foe(quirk)]);
      return optionsFor(state, unit(state, 'a0'), 'elite').find(({ action }) => action.type === 'skill' && action.skillId === slotOf(lastOf('cinderkid'), 1).id)!.score;
    };
    expect(score('copycat')).toBeLessThan(score());
  });
});
