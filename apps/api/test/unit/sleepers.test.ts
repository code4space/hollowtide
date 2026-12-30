import { describe, expect, it } from 'vitest';
import type { Depth } from '@hollowtide/contracts';
import { MOVE_WORDS, spoken } from './sleeper-words.js';
import { HARROW } from '../../src/content/sleepers/harrowhull.js';
import { SLEEPERS, TWISTS } from '../../src/content/sleepers.js';
import { SLEEPER_BEASTS, speciesNamed } from '../../src/content/species.js';
import { TITLES } from '../../src/content/titles.js';
import { applyAction } from '../../src/engine/battle.js';
import { buildSleeper } from '../../src/engine/enemies.js';
import { activeUnit } from '../../src/engine/rules.js';
import { act, attack, defend, only, passRound } from './combat-kit.js';
import { descend, heal, mine, named, onceMoved, partIn, reach, see, untilTell } from './sleeper-kit.js';

const DEPTHS: Depth[] = [1, 2, 3];

describe.each(SLEEPERS)('$species on paper', (def) => {
  it('has a page, a familiar that cannot be drawn, and titles of its own', () => {
    expect(SLEEPER_BEASTS.map(({ name }) => name)).toContain(def.species);
    expect(speciesNamed(def.familiar).source).toBe('mission');
    for (const depth of DEPTHS) expect(TITLES[def.depths[depth].title]).toBeTruthy();
  });
  it('knows a move for every beat, and says what helps against each', () => {
    const used = new Set(Object.values(def.cycles).flat(2));
    for (const id of used) expect(def.moves[id], id).toBeTruthy();
    expect(Object.keys(def.cycles).sort()).toEqual(['lead', ...def.parts.map(({ key }) => key)].sort());
    for (const [id, { skill, answer, tell }] of Object.entries(def.moves)) {
      expect(skill.id).toBe(id);
      expect(answer.length).toBeGreaterThan(20);
      expect(answer.length).toBeLessThanOrEqual(110);
      if (tell) expect(tell.stopped).toBeTruthy();
    }
  });
  it('gets stronger with every depth, and pays more', () => {
    for (const depth of [2, 3] as Depth[]) {
      const [now, before] = [def.depths[depth], def.depths[(depth - 1) as Depth]];
      expect(now.level).toBeGreaterThan(before.level);
      for (const [resource, amount] of Object.entries(before.reward)) expect(now.reward[resource as 'dust']).toBeGreaterThanOrEqual(amount);
    }
  });
  it('is written in short, plain words', () => {
    for (const text of spoken(def)) expect(text, text).not.toMatch(/\u2014/);
    expect(def.feats).toHaveLength(3);
    expect(def.notes.length).toBeGreaterThanOrEqual(3);
    for (const { text, hint } of def.notes) expect(text.length + hint.length).toBeLessThan(260);
  });
  it('shows its own moves in the fight, and what each is for', () => {
    const view = see(descend(def.id).state);
    const lead = view.units.find(({ boss }) => boss)!;
    expect(lead.skills.length).toBeGreaterThan(1);
    expect(view.boss!.sleeper).toMatchObject({ id: def.id, depth: 1, gates: def.gates });
    expect(view.units.filter(({ part }) => part)).toHaveLength(def.parts.length);
    expect(view.boss!.sleeper!.next).toMatchObject({ name: lead.intent!.label, danger: lead.intent!.danger });
    for (const unit of view.units.filter(({ side, away }) => side === 1 && !away)) expect(unit.intent).toMatchObject({ text: expect.stringMatching(MOVE_WORDS), answer: expect.any(String) });
  });
});

describe('the shape of the fight', () => {
  it('keeps a raised blow in sight on whoever raised it, until it falls', () => {
    const raised = untilTell(descend('harrowhull').state, 'anchorDrop');
    const arm = partIn(raised, 'anchor');
    const shown = (state: typeof raised) => see(state).units.find(({ id }) => id === arm.id)!.intent;
    expect(shown(raised)).toMatchObject({ label: 'Anchor Drop', targetId: arm.tell!.target, danger: 'high', raised: true, answer: expect.stringContaining('Guards') });
    expect(shown(onceMoved(raised, 'anchorDrop', defend).state)?.raised).toBeUndefined();
  });
  it('shows the first words of a Sleeper before anything else', () => {
    const { events } = descend('harrowhull');
    expect(only(events, 'boss')[0]!.text).toContain('opens one eye');
  });
  it('does not let one great blow skip a phase', () => {
    const start = descend('harrowhull').state;
    const next = structuredClone(start);
    for (const unit of mine(next)) unit.atk = 99_999;
    for (const unit of next.units) if (unit.part === 'hatch') unit.hp = 0;
    const { state, events } = act(next, attack('b0'));
    const lead = partIn(state, 'lead');
    expect(state.sleeper!.phase).toBe(2);
    expect(lead.hp).toBe(Math.round(lead.maxHp * SLEEPERS[0]!.gates[0]));
    expect(only(events, 'phase')).toEqual([expect.objectContaining({ phase: 2, unit: 'b0' })]);
  });
  it('comes back whole, cured and guarded into a new phase, and leaves the team a breath', () => {
    const start = descend('harrowhull').state;
    const wounded = structuredClone(start);
    Object.assign(partIn(wounded, 'lead'), { status: { kind: 'burn', turns: 3, by: 'a0' }, guard: 1 });
    const state = reach(wounded, 2);
    expect(partIn(state, 'lead')).toMatchObject({ status: null, broken: false, tell: null });
    expect(partIn(state, 'lead').guard).toBe(partIn(state, 'lead').maxGuard);
    expect(state.momentum[0]).toBeGreaterThan(start.momentum[0]);
  });
  it('raises an arm that has been down for long, and leaves one that has just been felled', () => {
    const start = structuredClone(descend('harrowhull').state);
    start.round = 6;
    Object.assign(partIn(start, 'anchor'), { hp: 0, fainted: true, fellIn: 1 });
    Object.assign(partIn(start, 'hatch'), { hp: 0, fainted: true, fellIn: 6 });
    Object.assign(partIn(start, 'lead'), { hp: 1 + Math.round(partIn(start, 'lead').maxHp * 0.7) });
    for (const unit of mine(start)) unit.atk = 9000;
    const { state } = act(start, attack('b0'));
    expect(state.sleeper!.phase).toBe(2);
    expect(partIn(state, 'anchor')).toMatchObject({ hp: partIn(state, 'anchor').maxHp, fainted: false });
    expect(partIn(state, 'hatch').hp).toBe(0);
    expect(see(state).units.find(({ id }) => id === partIn(state, 'hatch').id)!.backIn).toBe(HARROW.rests[2]);
    expect(see(state).units.find(({ id }) => id === partIn(state, 'anchor').id)).not.toHaveProperty('backIn');
  });
  it('stays Broken past a new phase, until its next turn is over', () => {
    const start = structuredClone(descend('harrowhull').state);
    Object.assign(partIn(start, 'lead'), { hp: 1 + Math.round(partIn(start, 'lead').maxHp * 0.7), guard: 0, broken: true });
    for (const unit of mine(start)) unit.atk = 9000;
    const { state } = act(start, attack('b0'));
    expect(state.sleeper!.phase).toBe(2);
    expect(partIn(state, 'lead')).toMatchObject({ broken: true, guard: 0 });
    const next = passRound(heal(state));
    expect(only(next.events, 'skip')).toContainEqual({ t: 'skip', unit: 'b0', reason: 'broken' });
    expect(partIn(passRound(heal(next.state)).state, 'lead')).toMatchObject({ broken: false });
  });
  it('is over once the great one falls, whatever else still stands', () => {
    const last = reach(descend('harrowhull').state, 3);
    partIn(last, 'lead').hp = 1;
    partIn(last, 'hatch').hp = 0;
    const { state, events } = act(last, attack('b0'));
    expect(state.winner).toBe(0);
    expect(state.units.filter(({ side, hp }) => side === 1 && hp > 0)).toEqual([]);
    expect(only(events, 'boss').at(-1)!.text).toBe(SLEEPERS[0]!.endText);
  });
  it('remembers what hurt, for the word afterwards', () => {
    let { state } = descend('harrowhull');
    for (let i = 0; i < 6; i++) state = act(state, attack('b0')).state;
    expect(state.sleeper!.toll.inkBroadside).toBeGreaterThan(0);
  });
  it('gives the same fight for the same seed', () => {
    const run = () => { let { state } = descend('harrowhull'); for (let i = 0; i < 12; i++) state = act(state, attack('b0')).state; return state; };
    expect(run()).toEqual(run());
  });
  it('puts each twist to work', () => {
    const plain = descend('harrowhull').state;
    const with_ = Object.fromEntries(TWISTS.map(({ id }) => [id, descend('harrowhull', { twist: id }).state]));
    expect(with_.moonless!.weather?.id).toBe('longDusk');
    expect(with_.thinIce!.units.map(({ maxGuard }) => maxGuard)).toEqual(plain.units.map(({ maxGuard }) => maxGuard - 1));
    expect(with_.heavyAir!.units[3]!.maxHp).toBeLessThan(plain.units[3]!.maxHp);
    expect(with_.heavyAir!.units[3]!.atk).toBeGreaterThan(plain.units[3]!.atk);
    expect(with_.echoes!.momentum[0]).toBeLessThan(plain.momentum[0]);
  });
  it('ends within the round limit when nobody does anything', () => {
    let { state } = descend('harrowhull', { team: buildSleeper({ id: 'harrowhull', depth: 1 }).map((unit) => ({ ...unit, part: undefined })) });
    for (let i = 0; state.winner === null && i < 600; i++) state = applyAction(state, activeUnit(state)!.side, defend).state;
    expect(state.winner).not.toBeNull();
  });
});

describe('Harrowhull', () => {
  it('hides behind the hatch, until the Hatch Arm is down', () => {
    const start = descend('harrowhull').state;
    const open = structuredClone(start);
    partIn(open, 'hatch').hp = 0;
    const [covered, bare] = [start, open].map((state) => only(act(state, attack('b0')).events, 'damage').find(({ unit }) => unit === 'b0')!.amount);
    expect(covered! / bare!).toBeLessThan(0.45);
    expect(see(start).boss!.sleeper!.marks).toHaveLength(1);
    expect(see(open).boss!.sleeper!.marks).toHaveLength(0);
  });
  it('raises the anchor a whole turn before it falls, and shows over whom', () => {
    const raised = untilTell(descend('harrowhull').state, 'anchorDrop');
    const view = see(raised);
    const target = partIn(raised, 'anchor').tell!.target!;
    expect(view.boss!.omen).toMatchObject({ name: 'Anchor Drop', target, answer: expect.stringContaining('Guards') });
    const next = onceMoved(heal(raised), 'anchorDrop', attack('b0'));
    expect(next.state.round).toBeGreaterThan(raised.round);
    expect(named(next.events, 'anchorDrop')[0]!.target).toBe(target);
  });
  it('sticks fast when the marked one Guards, and is open', () => {
    const raised = heal(untilTell(descend('harrowhull').state, 'anchorDrop'));
    const { state, events } = onceMoved(raised, 'anchorDrop', defend);
    expect(only(events, 'answered')).toHaveLength(1);
    expect(state.sleeper!.done.answered).toBe(1);
    expect(only(events, 'break').map(({ unit }) => unit)).toContain(partIn(raised, 'anchor').id);
  });
  it('takes most of somebody who does not Guard', () => {
    const raised = heal(untilTell(descend('harrowhull').state, 'anchorDrop'));
    const target = partIn(raised, 'anchor').tell!.target!;
    const { events } = onceMoved(raised, 'anchorDrop', attack('b0'));
    expect(only(events, 'answered')).toHaveLength(0);
    expect(only(events, 'damage').filter(({ unit, source }) => unit === target && source === 'boss')[0]!.amount).toBeGreaterThan(2000);
  });
  it('holds somebody fast in the second phase, and is uncovered while it does', () => {
    let now = heal(untilTell(reach(descend('harrowhull').state, 2), 'haulIn'));
    now = passRound(now).state;
    const held = mine(now).find(({ conditions }) => conditions.some(({ id }) => id === 'held'));
    expect(held).toBeTruthy();
    expect(see(now).boss!.sleeper!.marks).toHaveLength(0);
    const next = passRound(heal(now));
    expect(only(next.events, 'skip').filter(({ reason }) => reason === 'held').map(({ unit }) => unit)).toContain(held!.id);
    const freed = structuredClone(now);
    Object.assign(partIn(freed, 'hatch'), { hp: 1, barrier: 0 });
    for (const unit of mine(freed)) unit.atk = 9000;
    const after = act(freed, attack(partIn(freed, 'hatch').id)).state;
    expect(mine(after).flatMap(({ conditions }) => conditions.filter(({ id }) => id === 'held'))).toEqual([]);
  });
  it('pulls everybody under in the third, less for each arm that is down', () => {
    const third = untilTell(reach(descend('harrowhull').state, 3), 'everybodyUnder');
    expect(third.weather?.id).toBe('springTide');
    const lost = (down: string[]) => {
      const state = heal(third);
      for (const key of ['anchor', 'hatch']) Object.assign(partIn(state, key), { hp: partIn(state, key).maxHp, fainted: false, broken: false });
      for (const key of down) Object.assign(partIn(state, key), { hp: 0, fainted: true, fellIn: state.round, tell: null });
      const { events } = passRound(state);
      return { events, amount: only(events, 'damage').filter(({ source, by }) => source === 'boss' && by === 'b0').reduce((sum, { amount }) => sum + amount, 0) };
    };
    const [full, one, none] = [lost([]), lost(['anchor']), lost(['anchor', 'hatch'])];
    expect(one.amount).toBeLessThan(full.amount * 0.75);
    expect(none.amount).toBe(0);
    expect(only(none.events, 'answered').map(({ id }) => id)).toContain('everybodyUnder');
  });
});
