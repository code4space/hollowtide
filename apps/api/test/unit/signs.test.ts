import { describe, expect, it } from 'vitest';
import { skillsFor } from '../../src/content/skills.js';
import { SPECIES } from '../../src/content/species.js';
import type { Intent, TurnAction } from '../../src/engine/types.js';
import { battleView } from '../../src/engine/view.js';
import { act, attack, average, battle, cast, condition, defend, dummy, fighter, hitsOn, only, passRound, unit } from './combat-kit.js';

const row = { id: 'x', mode: 'normal' as const, version: 1, rewards: null, islandId: null };
const plan = (action: TurnAction): Intent => ({ action, danger: 'high' });
// Three against one that wants to hit a1
function planned(action: TurnAction = { type: 'attack', target: 'a1' }) {
  const state = battle([dummy(900), dummy(800), dummy(700)], [dummy(1)], { ai: 'elite' });
  Object.assign(unit(state, 'b0'), { intent: plan(action) });
  return state;
}
const signOf = (state: ReturnType<typeof planned>) => battleView(state, 0, row).units.find(({ id }) => id === 'b0')!.intent;

describe('the rope of the next round', () => {
  const nextOf = (state: ReturnType<typeof planned>) => battleView(state, 0, row).nextOrder;
  it('puts whoever goes first next round in front at once, and keeps its word', () => {
    const start = battle([fighter('Hopfuse', { spd: 500 }), dummy(900)], [dummy(1)]);
    const { state } = act(act(start, defend).state, cast('boltDash'));
    expect(nextOf(start)).toEqual(['a1', 'a0', 'b0']);
    expect(nextOf(state)).toEqual(['a0', 'a1', 'b0']);
    expect(passRound(state).state.order).toEqual(['a0', 'a1', 'b0']);
  });
  it('lets a chilled one fall behind and leaves the fallen out', () => {
    const state = battle([dummy(100)], [dummy(120), dummy(1)]);
    expect(nextOf(state)).toEqual(['b0', 'a0', 'b1']);
    unit(state, 'b0').status = { kind: 'chill', turns: 3 };
    Object.assign(unit(state, 'b1'), { hp: 0, fainted: true });
    expect(nextOf(state)).toEqual(['a0', 'b0']);
  });
  it('is what happens whenever nobody changes anything', () => {
    let state = battle([dummy(90), dummy(80)], [dummy(90), dummy(80)]);
    for (let round = 0; round < 5; round++) {
      const told = nextOf(state);
      state = passRound(state).state;
      expect(state.order).toEqual(told);
    }
  });
});

describe('the sign above a foe', () => {
  it('shows the plan while nothing stands in its way', () => {
    expect(signOf(planned())).toEqual({ label: 'Attack', targetId: 'a1', danger: 'high', hits: [{ id: 'a1', damage: expect.any(Number), fells: false }] });
  });
  it('says how much it will hurt, and takes it back once the foe is weakened', () => {
    const [hit] = signOf(planned())!.hits!;
    const weakened = planned();
    unit(weakened, 'b0').conditions = [condition('atkDown', 0.3, 2, 'a0')];
    expect(signOf(weakened)!.hits![0]!.damage).toBeLessThan(hit!.damage);
    const doomed = planned();
    unit(doomed, 'a1').hp = 1;
    expect(signOf(doomed)!.hits).toMatchObject([{ id: 'a1', fells: true }]);
  });
  it('is right about the damage on average', () => {
    const start = battle([dummy(900), dummy(800)], [dummy(1000)]);
    Object.assign(unit(start, 'b0'), { intent: plan({ type: 'attack', target: 'a1' }) });
    const [hit] = signOf(start)!.hits!;
    const lost = average(Array.from({ length: 300 }, (_, i) => hitsOn(act({ ...start, rng: i * 7919 }, attack('a1')).events, 'a1').reduce((sum, { amount }) => sum + amount, 0)));
    expect(Math.abs(hit!.damage - lost) / lost).toBeLessThan(0.08);
  });
  it('names everybody a wide move reaches, and nobody for a Guard', () => {
    const wide = battle([dummy(900), dummy(800), dummy(700)], [fighter(SPECIES.find((species) => skillsFor(species).some(({ id }) => id === 'wildfireRun'))!, { spd: 1 })], { ai: 'elite' });
    Object.assign(unit(wide, 'b0'), { intent: plan({ type: 'skill', skillId: 'wildfireRun', target: 'a1' }) });
    expect(signOf(wide)!.hits!.map(({ id }) => id)).toEqual(['a0', 'a1', 'a2']);
    expect(signOf(planned({ type: 'defend' }))!.hits).toBeUndefined();
  });
  it('names whoever covers the target', () => {
    const covered = planned();
    unit(covered, 'a0').covering = 'a1';
    expect(signOf(covered)!.hits).toMatchObject([{ id: 'a0' }]);
  });
  it('turns to whoever lures or taunts it, and tells the truth', () => {
    const lured = planned();
    unit(lured, 'b0').luredTo = 'a2';
    expect(signOf(lured)).toMatchObject({ label: 'Attack', targetId: 'a2' });
    const taunted = planned();
    unit(taunted, 'a0').taunting = true;
    expect(signOf(taunted)).toMatchObject({ targetId: 'a0' });

    let state = lured, hits: string[] = [];
    for (let turn = 0; turn < 3; turn++) {
      const step = act(state, defend);
      state = step.state;
      hits = [...hits, ...only(step.events, 'move').filter(({ unit: id }) => id === 'b0').map(({ target }) => target!)];
    }
    expect(hits[0]).toBe('a2');
  });
  it('survives the end, with nobody left to aim at', () => {
    const over = planned();
    for (const id of ['a0', 'a1', 'a2']) Object.assign(unit(over, id), { hp: 0, fainted: true });
    expect(() => signOf(over)).not.toThrow();
  });
  it('leaves somebody who hides or has fallen', () => {
    const hidden = planned();
    unit(hidden, 'a1').hidden = true;
    expect(signOf(hidden)!.targetId).not.toBe('a1');
    const fallen = planned();
    Object.assign(unit(fallen, 'a1'), { hp: 0, fainted: true });
    expect(signOf(fallen)!.targetId).not.toBe('a1');
  });
  it('says so when the plan fell through', () => {
    const skillId = unit(planned(), 'b0').skills[0]!.id;
    const muffled = planned({ type: 'skill', skillId, target: 'a1' });
    expect(signOf(muffled)!.unsure).toBeUndefined();
    unit(muffled, 'b0').conditions = [condition('muffled', 1, 2, 'a0')];
    expect(signOf(muffled)).toEqual({ label: 'Thinking again', targetId: null, danger: 'low', unsure: true });

    const drained = planned({ type: 'ultimate', target: 'a1' });
    drained.momentum[1] = 100;
    expect(signOf(drained)!.unsure).toBeUndefined();
    drained.momentum[1] = 80;
    expect(signOf(drained)!.unsure).toBe(true);
  });
  it('keeps a skill that will be ready when its turn begins', () => {
    const state = planned({ type: 'skill', skillId: unit(planned(), 'b0').skills[0]!.id, target: 'a1' });
    const [skill] = unit(state, 'b0').skills;
    skill!.cooldown = 1;
    expect(signOf(state)!.unsure).toBeUndefined();
    skill!.cooldown = 2;
    expect(signOf(state)!.unsure).toBe(true);
  });
});
