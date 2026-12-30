import { describe, expect, it } from 'vitest';
import { COMMANDS } from '../../src/content/captain.js';
import { SLEEPERS } from '../../src/content/sleepers.js';
import { RIPENS } from '../../src/content/conditions.js';
import { duelSetup } from '../../src/content/duels.js';
import { unfolded, type SkillEffect } from '../../src/content/effects.js';
import { KITS } from '../../src/content/kits.js';
import { ROSTER, type KitId } from '../../src/content/roster.js';
import { ELEMENT_SKILLS, ultimateOf } from '../../src/content/skills.js';
import { SPECIES } from '../../src/content/species.js';
import { chooseIntent, optionsFor, resolveIntent } from '../../src/engine/ai.js';
import { applyAction, createBattle } from '../../src/engine/battle.js';
import { judge } from '../../src/engine/effects/index.js';
import { Foresight } from '../../src/engine/foresight.js';
import { pick } from '../../src/engine/rng.js';
import { activeUnit, elementOf } from '../../src/engine/rules.js';
import { targetsFor } from '../../src/engine/targets.js';
import type { BattleState } from '../../src/engine/types.js';
import { busyField, checkSound, checkWords, visible } from './ability-kit.js';
import { act, battle, cast, defend, dummy, fighter, lastOf, only, unit, unleash } from './combat-kit.js';

const KIT_IDS = Object.keys(KITS) as KitId[];
const ALL = KIT_IDS.map((kit) => ({ kit, ...ultimateOf({ kit }) }));
const FEATURE = ['volley', 'summon', 'encore', 'revive', 'feast', 'ripen', 'again', 'anchor'];

// Teammates have moves to repeat, and the bar is full
function stage(kit: KitId, seed: number): BattleState {
  const state = busyField(kit, seed);
  state.momentum[0] = 100;
  for (const id of ['a1', 'a2']) unit(state, id).lastSkill = unit(state, id).skills[0]!.id;
  return state;
}

const MANY = 71 + 2 * SLEEPERS.length;
describe('the ultimates', () => {
  it('are one for each line and each great beast, and nobody shares one', () => {
    expect(ALL).toHaveLength(MANY);
    const others = [...KIT_IDS.flatMap((kit) => [KITS[kit].knack, KITS[kit].signature]), ...Object.values(ELEMENT_SKILLS), ...Object.values(COMMANDS), { id: 'attack', name: 'Attack', description: '' }, { id: 'defend', name: 'Defend', description: '' }];
    for (const key of ['id', 'name', 'description'] as const) {
      expect(new Set(ALL.map((each) => each[key])).size).toBe(MANY);
      expect(others.map((each) => each[key]).filter((value) => ALL.some((each) => each[key] === value))).toEqual([]);
    }
    expect(new Set(ALL.map(({ effects }) => JSON.stringify(effects))).size).toBe(MANY);
  });
  it('belong to the whole family, in every form', () => {
    for (const species of ROSTER) expect(ultimateOf(species)).toBe(KITS[species.kit].ultimate);
  });
  it('use every kind of effect that was made for them', () => {
    const kinds = new Set(ALL.flatMap(({ effects }) => unfolded(effects).map(({ kind }) => kind)));
    for (const kind of FEATURE) expect(kinds).toContain(kind);
  });
  it('are described in short, plain sentences', () => {
    for (const { id, name, description } of ALL) {
      expect(id).toMatch(/^[a-zA-Z]{3,24}$/);
      expect(name.length).toBeLessThanOrEqual(30);
      expect(description.length, name).toBeLessThan(190);
      expect(name + description).not.toMatch(/\u2014|\.$/);
    }
  });
});

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const says = (description: string, count: number, what: string) => new RegExp(`\\b(${count}|${WORDS[count]})( more)? ${what}`, 'i').test(description);
const turnsIn = (effects: SkillEffect[]) => unfolded(effects).flatMap((effect) => ('turns' in effect ? [effect.turns] : effect.kind === 'ripen' ? [RIPENS] : []));
describe('what the player reads', () => {
  it.each(ALL)('$name: $description', ({ description, effects }) => checkWords(description, effects));
  it.each(ALL)('$name counts turns, rounds, shots and Guard right', ({ description, effects }) => {
    const told = (effect: SkillEffect): boolean => {
      switch (effect.kind) {
        case 'summon': return says(description, effect.rounds, 'rounds');
        case 'volley': return says(description, effect.shots, '\\w+') || (effect.shots === 5 && description.includes('five times'));
        case 'hit': return (effect.hits ? says(description, effect.hits, '\\w+') : true) && (effect.guardDamage ? says(description, effect.guardDamage, 'Guard') : true);
        case 'mend': case 'chip': return says(description, effect.guard, 'Guard');
        case 'refresh': return description.includes(`by ${effect.turns}`);
        default: return true;
      }
    };
    for (const effect of unfolded(effects)) expect(told(effect), JSON.stringify(effect)).toBe(true);
    for (const [, turns] of description.matchAll(/(\d) turns?\b/g)) expect(turnsIn(effects)).toContain(Number(turns));
  });
});

describe('every ultimate', () => {
  it.each(ALL)('$name works for a player', ({ kit, id, name, target }) => {
    for (let seed = 1; seed <= 8; seed++) {
      const { events, state } = act(stage(kit, seed * 97), unleash(target === 'enemy' ? 'b0' : 'a0'));
      expect(events[0]).toEqual({ t: 'momentum', side: 0, value: 0 });
      expect(events[1]).toMatchObject({ t: 'move', unit: 'a0', id, name, style: 'ultimate', target: target === 'enemy' ? 'b0' : null });
      expect(visible(events)).not.toEqual([]);
      checkSound(state, events);
    }
  });
  it.each(ALL)('$name brings a fallen teammate and a lone fighter no trouble', ({ kit, target }) => {
    for (const down of [['a1'], ['a1', 'a2'], ['a1', 'a2', 'b1', 'b2']]) {
      const state = stage(kit, 5);
      for (const each of down) Object.assign(unit(state, each), { hp: 0, fainted: true, status: null, conditions: [], barrier: 0 });
      let step = act(state, unleash(target === 'enemy' ? 'b0' : 'a0'));
      checkSound(step.state, step.events);
      for (let turns = 0; turns < 8 && step.state.winner === null; turns++) {
        step = act(step.state, defend);
        checkSound(step.state, step.events);
      }
    }
  });
  it.each(ALL)('$name is understood by the AI', ({ kit, target, element, effects }) => {
    const state = stage(kit, 5);
    const user = activeUnit(state)!;
    const before = structuredClone(state);
    const targets = target === 'enemy' ? targetsFor(state, user) : [user];
    const plans = targets.map((aimed) => judge({ state, user, target: aimed, element: element ?? elementOf(user), boost: 1, sight: new Foresight(state, user, true), skilled: true }, effects));
    for (const { score, damage } of plans) expect(Number.isFinite(score) && Number.isFinite(damage)).toBe(true);
    expect(Math.max(...plans.map(({ score }) => score))).toBeGreaterThan(0);
    for (const aimed of targets) {
      user.intent = { action: { type: 'ultimate', target: aimed.id }, danger: 'high' };
      expect(resolveIntent(state, user, 'elite')).toEqual({ type: 'ultimate', target: aimed.id });
    }
    user.intent = null;
    expect(state).toEqual(before);
  });
  it.each(KIT_IDS)('of %s is used by an enemy, and the battle goes on', (kit) => {
    const { id } = ultimateOf({ kit });
    const used = new Set<string>();
    for (let seed = 1; seed <= 12 && !used.has(id); seed++) {
      const rng = { rng: seed * 7919 };
      const other = () => duelSetup(pick(rng, SPECIES));
      let { state } = createBattle({ seed, teams: [[other(), other(), other()], [duelSetup(lastOf(kit)), other(), other()]], ai: [null, 'elite'] });
      while (state.winner === null) {
        state.momentum[1] = 100;
        const step = applyAction(state, 0, chooseIntent(state, activeUnit(state)!, 'elite', 0).action);
        state = step.state;
        checkSound(state, step.events);
        for (const move of only(step.events, 'move')) if (move.style === 'ultimate') used.add(move.id);
      }
    }
    expect(used).toContain(id);
  });
});

describe('the bar', () => {
  it('has to be full, and is empty afterwards for the whole team', () => {
    const state = stage('cinderkid', 3);
    state.momentum[0] = 99;
    expect(() => act(state, unleash())).toThrow('Momentum is not full');
    state.momentum[0] = 100;
    const after = act(state, unleash()).state;
    expect(() => act(after, unleash())).toThrow('Momentum is not full');
  });
  it('is not needed for anything else, and the ultimate has no cooldown of its own', () => {
    const state = stage('cinderkid', 3);
    const after = act(state, unleash()).state;
    expect(unit(after, 'a0').skills.map(({ cooldown }) => cooldown)).toEqual(unit(state, 'a0').skills.map(({ cooldown }) => cooldown));
    expect(unit(after, 'a0').lastSkill).toBe(unit(state, 'a0').lastSkill);
  });
  it('can be spent while Muffled, for only skills are forbidden', () => {
    const state = battle([fighter('Slagbuck', { spd: 900 })], [dummy()]);
    state.momentum[0] = 100;
    unit(state, 'a0').conditions = [{ id: 'muffled', turns: 1, amount: 1, since: 0, by: 'b0' }];
    expect(() => act(state, cast(unit(state, 'a0').skills[0]!.id))).toThrow(/Muffled/);
    expect(only(act(state, unleash()).events, 'move')[0]).toMatchObject({ style: 'ultimate' });
  });
  it('is never spent by a wild foe, and by one foe at a time', () => {
    const theirs = () => battle([dummy(900)], [dummy(3), dummy(2), dummy(1)]);
    const wild = theirs();
    wild.momentum[1] = 100;
    expect(optionsFor(wild, unit(wild, 'b0'), 'wild').some(({ action }) => action.type === 'ultimate')).toBe(false);
    expect(optionsFor(wild, unit(wild, 'b0'), 'trainer').some(({ action }) => action.type === 'ultimate')).toBe(true);
    unit(wild, 'b1').intent = { action: { type: 'ultimate', target: 'a0' }, danger: 'high' };
    expect(chooseIntent(wild, unit(wild, 'b0'), 'boss').action.type).not.toBe('ultimate');
  });
});
