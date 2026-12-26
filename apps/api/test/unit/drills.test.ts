import { describe, expect, it } from 'vitest';
import type { BattleAction, BattleEvent, BattleView, DrillNumber, PracticeId } from '@hollowtide/contracts';
import { COMMANDS } from '../../src/content/captain.js';
import { PEOPLE } from '../../src/content/cast.js';
import { DRILLS } from '../../src/content/drills/index.js';
import { DRILL_STEPS, JOURNEY } from '../../src/content/journey.js';
import { getLesson } from '../../src/content/practice.js';
import { applyAction, type Outcome } from '../../src/engine/battle.js';
import { heardBy } from '../../src/engine/captain.js';
import { answerTo, cardOf, openDrill, playDrill, refusalTo } from '../../src/engine/drills/index.js';
import { leastHealth } from '../../src/engine/drills/plans.js';
import { pick } from '../../src/engine/rng.js';
import { activeUnit, alive, skillDef, unitOf } from '../../src/engine/rules.js';
import { targetsFor } from '../../src/engine/targets.js';
import type { BattleState } from '../../src/engine/types.js';
import { battleView } from '../../src/engine/view.js';

const IDS = Object.keys(DRILLS) as PracticeId[];
const see = (state: BattleState): BattleView => battleView(state, 0, { id: 'x', mode: 'practice', version: 1, rewards: null, islandId: null });

// Everything the rules would let the player do
function legal(state: BattleState): BattleAction[] {
  const unit = activeUnit(state)!;
  const foes = targetsFor(state, unit).map(({ id }) => id);
  const skills = unit.skills.flatMap(({ id: skillId }): BattleAction[] => {
    const { target, anyone } = skillDef(unit, skillId)!;
    const targets = anyone ? state.units.map(({ id }) => id) : target === 'enemy' ? foes : target === 'ally' ? alive(state, 0).map(({ id }) => id) : [unit.id];
    return targets.map((id) => ({ type: 'skill', skillId, target: id }));
  });
  const commands = (state.captains?.[0]?.commands ?? []).flatMap(({ id: commandId }) => heardBy(state, unit, COMMANDS[commandId]).map(({ id }): BattleAction => ({ type: 'command', commandId, target: id })));
  return [{ type: 'defend' } as const, ...foes.flatMap((target): BattleAction[] => [{ type: 'attack', target }, { type: 'ultimate', target }]), ...skills, ...commands].filter((action) => {
    try { applyAction(state, 0, action); return true; } catch { return false; }
  });
}

interface Step { state: BattleState; view: BattleView; action: BattleAction; next: Outcome }
// Every asked step, done as asked
function walk(id: PracticeId): { steps: Step[]; free: BattleState } {
  let { state } = openDrill(id) as Outcome;
  const steps: Step[] = [];
  for (const beat of DRILLS[id]!.beats) {
    const action = answerTo(state);
    if (!action) throw new Error(`${id}: "${beat.title}" cannot be done`);
    const next = playDrill(state, action);
    steps.push({ state, view: see(state), action, next });
    ({ state } = next);
  }
  return { steps, free: state };
}
const WALKS = new Map(IDS.map((id) => [id, walk(id)]));
const each = (check: (step: Step, name: string, at: number, id: PracticeId) => void) => {
  for (const [id, { steps }] of WALKS) steps.forEach((step, at) => check(step, `${id} ${at + 1}, ${step.view.drill!.title}`, at, id));
};

const has = (kind: BattleEvent['t'], unit?: string) => ({ events }: Outcome) => events.some((event) => event.t === kind && (!unit || ('unit' in event && event.unit === unit)));
const most = ([first, ...others]: DrillNumber[]) => others.length > 0 && others.every(({ value }) => first!.value > value);
const least = ([first, ...others]: DrillNumber[]) => others.length > 0 && others.every(({ value }) => first!.value < value);
type Promise_ = (next: Outcome, compare: DrillNumber[]) => boolean;
// What the words after each step claim
const PROMISES: Record<string, Promise_[]> = {
  turns: [
    has('damage', 'b0'),
    (next, compare) => has('guard', 'b0')(next) && most(compare),
    (_, compare) => least(compare),
    has('break', 'b0'),
    (next, compare) => most(compare) && has('skip', 'b0')(next),
  ],
  captain: [
    (_, compare) => most(compare) && compare[1]!.value === 0,
    has('condition', 'a1'),
    ({ state }) => state.order[state.turn] === 'a1',
    (next, compare) => most(compare) && compare[1]!.value === 0 && compare[2]!.value === 0 && has('skip', 'b1')(next),
    ({ state }) => activeUnit(state)!.id === 'a0',
    (next, [now, before, had]) => has('faint', 'b0')(next) && now!.value >= had!.value && before!.value < had!.value,
  ],
  together: [
    (next) => has('status', 'b0')(next) && next.state.units.filter(({ side }) => side === 0).length === 3,
    (next, compare) => most(compare) && has('chain', 'b0')(next),
    (next, compare) => most(compare) && has('reaction', 'b0')(next) && has('break', 'b0')(next) && has('status', 'b1')(next) && has('skip', 'b0')(next),
    ({ state }) => state.momentum[0] === 100 && activeUnit(state)!.id === 'a1',
    (next, compare) => most(compare) && has('faint', 'b0')(next),
  ],
  weather: [
    (next, compare) => most(compare) && has('status', 'a1')(next),
    (next) => has('cured', 'a1')(next) && next.state.weather!.id === 'springTide',
    (_, compare) => most(compare),
    (_, compare) => least(compare),
  ],
  elements: [(_, compare) => most(compare), (_, compare) => most(compare), has('break', 'b1'), (_, compare) => least(compare)],
  ultimates: [({ state }) => state.momentum[0] === 100, (next, compare) => least(compare) && has('break', 'b0')(next) && has('skip', 'b0')(next)],
};

describe('a drill', () => {
  it('exists for every one the guide asks for, and its step leads there', () => {
    for (const [lesson, step] of Object.entries(DRILL_STEPS)) {
      expect(IDS).toContain(lesson);
      expect(JOURNEY.find(({ id }) => id === step)!.to).toBe(`/practice/${lesson}`);
      expect(getLesson(lesson as PracticeId).teaches.length).toBeGreaterThan(1);
    }
  });
  it('can be played to its end by doing what it asks', () => {
    each(({ view }, name, at, id) => expect([view.drill!.at, view.drill!.of, view.drill!.free], name).toEqual([at + 1, DRILLS[id]!.beats.length + 1, null]));
    for (const [id, { free }] of WALKS) {
      let state = free;
      expect(see(state).drill, id).toMatchObject({ asks: null, free: DRILLS[id]!.free.turns, at: DRILLS[id]!.beats.length + 1 });
      while (state.winner === null) ({ state } = playDrill(state, legal(state)[0]!));
      expect(state.winner, id).toBe(0);
      expect(see(state).drill, id).toMatchObject({ pages: [], asks: null, free: 0 });
    }
  });
  it('is the same every time', () => {
    for (const id of IDS) expect(JSON.stringify(walk(id))).toBe(JSON.stringify(WALKS.get(id)));
  });
  it('meets foes without habits, who say what they are up to', () => {
    each(({ state, view }, name) => {
      expect(state.units.filter(({ quirk }) => quirk), name).toEqual([]);
      const threats = view.units.flatMap(({ side, intent }) => (side === 1 && intent?.hits ? intent.hits : []));
      for (const { id, damage } of threats) {
        expect(unitOf(state, id)?.side, name).toBe(0);
        expect(damage, name).toBeGreaterThan(0);
      }
    });
  });
  it('keeps every promise its words make', () => {
    each(({ next }, name, at, id) => expect(PROMISES[id]![at]!(next, see(next.state).drill!.result!.compare), name).toBe(true));
    for (const id of IDS) expect(PROMISES[id], id).toHaveLength(DRILLS[id]!.beats.length);
  });
  it('refuses whatever else the rules allow, and says why', () => {
    each(({ state, view, action }, name) => {
      const { asks } = view.drill!;
      const others = legal(state).filter((other) => refusalTo(state, other) !== null);
      expect(others.length, name).toBeGreaterThan(2);
      for (const other of legal(state)) {
        const isAnswer = cardOf(other) === cardOf(action) && refusalTo(state, other) === null;
        if (isAnswer) continue;
        const refusal = refusalTo(state, other)!;
        expect(refusal, `${name}: ${JSON.stringify(other)}`).toMatch(/^[A-Z].{20,150}[.?!]$/);
        expect(refusal).not.toMatch(/wrong/i);
        const isLit = asks!.cards.includes(cardOf(other)) && (cardOf(other) !== cardOf(action) || asks!.targets.includes('target' in other ? other.target! : ''));
        if (isLit) expect(refusal, `${name}: ${JSON.stringify(other)}`).not.toBe(asks!.refusal);
      }
    });
  });
  it('leaves a choice in most steps, and never tells which one is right', () => {
    let choices = 0;
    let steps = 0;
    each(({ view }) => {
      steps += 1;
      const { cards, targets } = view.drill!.asks!;
      if (cards.length > 1 || targets.length > 1) choices += 1;
      expect([...cards], 'in no telling order').toEqual([...cards].sort());
      expect([...targets]).toEqual([...targets].sort());
    });
    expect(choices).toBe(steps);
  });
  it('lights only what is there, and points only at what can be seen', () => {
    each(({ state, view }, name) => {
      const actor = view.units.find(({ id }) => id === view.activeUnit)!;
      const cards = ['attack', 'defend', 'ultimate', ...actor.skills.map(({ id }) => id), ...(view.captain?.commands.map(({ id }) => id) ?? [])];
      const { asks, pages } = view.drill!;
      for (const card of asks!.cards) expect(legal(state).map(cardOf), `${name}: ${card}`).toContain(card);
      for (const target of asks!.targets) expect(unitOf(state, target)?.hp, `${name}: ${target}`).toBeGreaterThan(0);
      for (const { look } of pages) {
        if (!look) continue;
        if (look.at === 'weather') expect(view.weather, name).not.toBeNull();
        else if (look.at === 'resolve') expect(view.captain, name).not.toBeNull();
        else if (look.at === 'bonuses') expect(view.teamBonuses.length, name).toBeGreaterThan(0);
        else if (look.at === 'card') expect(cards, name).toContain(look.id);
        else if (look.at === 'sign') expect(view.units.find(({ id }) => id === look.id)?.intent, name).toMatchObject({ label: expect.not.stringContaining('Thinking') });
        else if (look.id) expect(unitOf(state, look.id)?.hp, name).toBeGreaterThan(0);
      }
    });
  });
  it('shows no number that would not come true', () => {
    each(({ state, view }, name) => {
      const lit = view.forecast.filter(({ action, target }) => view.drill!.asks!.cards.includes(action) && view.drill!.asks!.targets.includes(target));
      for (const { fells, target } of lit) if (fells) expect(leastHealth(state, unitOf(state, target)!), `${name}: ${target}`).toBe(0);
    });
  });
  it('speaks in short lines that anybody can read', () => {
    const fits = (text: string, most: number, name: string) => {
      expect(text.length, `${name}: ${text}`).toBeLessThanOrEqual(most);
      expect(text, name).not.toMatch(/[\u2013\u2014]|undefined|NaN|\bnull\b/);
    };
    const people = Object.keys(PEOPLE);
    each(({ view, next }, name) => {
      const { title, pages, asks } = view.drill!;
      expect(pages.length, name).toBeGreaterThan(0);
      expect(pages.length, name).toBeLessThanOrEqual(3);
      fits(title, 26, name);
      fits(asks!.task, 78, name);
      for (const { text, portrait } of pages) { fits(text, 125, name); expect(people).toContain(portrait); }
      const { result } = see(next.state).drill!;
      fits(result!.title, 26, name);
      fits(result!.text, 150, name);
      expect(result!.compare.length).toBeLessThanOrEqual(3);
    });
    for (const id of IDS) for (const { text } of see(WALKS.get(id)!.free).drill!.pages) fits(text, 125, id);
  });
});

// Tried in this order, whatever the drill would like to see
type Habit = (action: BattleAction, state: BattleState) => number;
const isOn = (action: BattleAction, state: BattleState, at: 0 | -1) => 'target' in action && action.target === alive(state, 1).at(at)?.id;
const HABITS: Record<string, Habit> = {
  'attacks whoever stands first': (action, state) => Number(action.type === 'attack') + Number(isOn(action, state, 0)),
  'attacks whoever stands last': (action, state) => Number(action.type === 'attack') + Number(isOn(action, state, -1)),
  'only guards': (action) => Number(action.type === 'defend'),
  'only uses skills': (action, state) => 2 * Number(action.type === 'skill') + Number(isOn(action, state, 0)),
  'saves nothing': (action) => Number(action.type === 'ultimate'),
};
const favourite = (state: BattleState, habit: Habit) => legal(state).filter((action) => refusalTo(state, action) === null).sort((a, b) => habit(b, state) - habit(a, state))[0]!;
interface Turn { state: BattleState; view: BattleView; action: BattleAction; next: BattleState }
function playFree(id: PracticeId, choose: (state: BattleState) => BattleAction): Turn[] {
  const turns: Turn[] = [];
  for (let state = WALKS.get(id)!.free; state.winner === null && turns.length < 40;) {
    const action = choose(state);
    const { state: next } = playDrill(state, action);
    turns.push({ state, view: see(state), action, next });
    state = next;
  }
  return turns;
}
const plays = IDS.flatMap((id) => Object.entries(HABITS).map(([name, habit]): [PracticeId, string, Turn[]] => [id, name, playFree(id, (state) => favourite(state, habit))]));

describe('the goal of the free turns', () => {
  it('is shown from the first of them, and not before', () => {
    each(({ view }, name) => expect(view.drill!.goal, name).toBeNull());
    for (const id of IDS) {
      const { goal } = see(WALKS.get(id)!.free).drill!;
      expect(goal, id).toMatchObject({ done: false });
      expect(goal!.task.length, id).toBeLessThanOrEqual(56);
    }
  });
  it.each(plays)('%s: is reached once by somebody who %s, and nobody is kept for long', (_, name, turns) => {
    const last = turns.at(-1)!.next;
    expect(last, name).toMatchObject({ winner: 0, drill: { done: true } });
    expect(turns.length).toBeLessThanOrEqual(13);
  });
  it.each(plays)('%s: whoever %s hears what was let go, in real numbers', (id, _, turns) => {
    for (const { view, state, next } of turns) {
      const { result, misses = 0, done } = next.drill!;
      const isMiss = misses > (state.drill!.misses ?? 0);
      expect(`${result!.title} ${result!.text}`).not.toMatch(/undefined|NaN|\u2014|That counts too|Fair enough|Steady/);
      expect(result!.text.length, result!.text).toBeLessThanOrEqual(150);
      expect(result!.title.length).toBeLessThanOrEqual(26);
      if (done && !state.drill!.done) expect(/\d/.test(result!.text + result!.compare.map(({ value }) => value).join()), result!.text).toBe(true);
      if (isMiss && !['Caught, just', 'One less', 'Broken'].includes(result!.title)) {
        expect(result!.compare.length > 0 || /\d/.test(result!.text), `${id}: ${result!.text}`).toBe(true);
      }
      expect(view.drill!.goal!.done).toBe(Boolean(state.drill!.done));
    }
  });
  it('gets clearer help after two chances let go, and is asked for after three', () => {
    for (const [id, name, turns] of plays) for (const { state, view, next } of turns) {
      const { misses = 0, done } = state.drill!;
      const { asks, goal, pages, free } = view.drill!;
      if (done || misses < 2) expect(goal!.task, `${id}, ${name}`).toBe(DRILLS[id]!.free.goal.task);
      if (done || misses < 3) expect(asks, `${id}, ${name}`).toBeNull();
      else expect(asks === null).toBe(goal!.task === DRILLS[id]!.free.goal.task);
      expect(free === null).toBe(asks !== null);
      if (misses < 2 && (next.drill!.misses ?? 0) === 2 && next.winner === null) expect(see(next).drill!.pages, id).toEqual([DRILLS[id]!.free.goal.hint]);
      else if (state.drill!.free > 0 && !state.drill!.nudged) expect(pages).toEqual([]);
    }
  });
  it('is not reached by plain hits where it takes more', () => {
    const plain = (id: PracticeId) => playFree(id, (state) => favourite(state, HABITS['attacks whoever stands first']!));
    for (const id of ['together', 'captain'] as const) {
      const turns = plain(id);
      expect(turns.length, id).toBeGreaterThan(DRILLS[id]!.free.turns);
      expect(turns.slice(0, DRILLS[id]!.free.turns).every(({ next }) => !next.drill!.done), id).toBe(true);
    }
    const [, missed] = plain('together');
    expect(missed!.next.drill!.result).toMatchObject({ title: 'No first link' });
    expect(least(missed!.next.drill!.result!.compare)).toBe(true);
  });
  it('says so when a sign was ignored that would have felled somebody', () => {
    const { free } = WALKS.get('turns')!;
    let state = playDrill(free, { type: 'attack', target: 'b1' }).state;
    unitOf(state, 'a0')!.hp = 20;
    ({ state } = playDrill(state, { type: 'attack', target: 'b1' }));
    expect(state.drill).toMatchObject({ misses: 1, result: { title: 'Caught, just' } });
  });
  it('keeps the last foe up until it is reached, and says why', () => {
    const { free } = WALKS.get('together')!;
    const state = structuredClone(free);
    unitOf(state, 'b1')!.hp = 5;
    expect(see(state).forecast.every(({ fells, holds }) => !fells && holds)).toBe(true);
    const { state: next } = playDrill(state, { type: 'attack', target: 'b1' });
    expect([unitOf(next, 'b1')!.hp > 0, next.winner, next.drill!.result!.title]).toEqual([true, null, 'Still on its feet']);
  });
  it('lets go of somebody who never can', () => {
    let { free: state } = WALKS.get('weather')!;
    state = structuredClone(state);
    Object.assign(unitOf(state, 'b0')!, { hp: 0, fainted: true });
    for (let i = 0; state.winner === null && i < 30; i++) ({ state } = playDrill(state, { type: 'defend' }));
    expect(state).toMatchObject({ winner: 0 });
    expect(state.drill!.done).toBeUndefined();
  });
});

describe('steps that teach how to read a plate', () => {
  it('show no forecast before the answer, and the numbers right after it', () => {
    const steps = [...WALKS.values()].flatMap((walked) => walked.steps);
    const unaided = steps.filter(({ view }) => view.forecast.length === 0);
    expect(unaided.length).toBeGreaterThan(8);
    each(({ view, state }, name) => {
      const { asks } = view.drill!;
      const isAsked = /"Weak"|fears/.test(JSON.stringify(DRILLS[state.drill!.id]!.beats[state.drill!.beat]!.asks)) && asks!.targets.length > 1;
      if (isAsked) expect(view.forecast, name).toEqual([]);
      // Whoever is told to compare has to see the numbers
      if (/numbers? over/.test(JSON.stringify(DRILLS[state.drill!.id]!.beats[state.drill!.beat]!))) expect(view.forecast.length, name).toBeGreaterThan(0);
    });
    expect(see(WALKS.get('elements')!.free).forecast).toEqual([]);
    const { state } = playDrill(WALKS.get('elements')!.free, { type: 'attack', target: 'b1' });
    expect(see(state).forecast.length).toBeGreaterThan(0);
  });
});

describe('the free turns of a drill', () => {
  const TRIES = 40;
  it.each(IDS)('%s cannot be lost, whatever the player does, and always gets an answer', (id) => {
    const dice = { rng: 7 };
    const answers = new Set<string>();
    for (let i = 0; i < TRIES; i++) {
      let state = WALKS.get(id)!.free;
      for (let turns = 0; state.winner === null; turns++) {
        expect(turns).toBeLessThan(20);
        ({ state } = playDrill(state, pick(dice, legal(state))));
        const { result } = see(state).drill!;
        expect(result!.text.length).toBeGreaterThan(20);
        answers.add(result!.title);
        expect(`${result!.title} ${result!.text}`).not.toMatch(/undefined|NaN|\u2014/);
      }
      expect(state.winner).toBe(0);
      expect(state.units.filter(({ side, fainted }) => side === 0 && fainted)).toEqual([]);
    }
    expect(answers.size).toBeGreaterThan(4);
  });
});

describe('a drill that no longer fits', () => {
  it('lets the player go on as they like', () => {
    const { state } = openDrill('turns');
    Object.assign(unitOf(state, 'b0')!, { hp: 0, fainted: true });
    expect(answerTo(state)).toBeNull();
    expect(refusalTo(state, { type: 'defend' })).toBeNull();
    let now: BattleState = state;
    for (let i = 0; now.winner === null && i < 20; i++) ({ state: now } = playDrill(now, { type: 'defend' }));
    expect(now.winner).toBe(0);
  });
});
