import { describe, expect, it } from 'vitest';
import type { BattleAction } from '@hollowtide/contracts';
import { KITS } from '../../src/content/kits.js';
import { SLEEPERS } from '../../src/content/sleepers.js';
import { ROSTER, type KitId } from '../../src/content/roster.js';
import { ELEMENT_SKILLS, SIGNATURE_LEVEL, skillsFor } from '../../src/content/skills.js';
import { SLEEPER_BEASTS, SPECIES, WARDEN_BEASTS } from '../../src/content/species.js';
import { TRAITS, traitOf } from '../../src/content/traits.js';
import { chooseIntent, resolveIntent } from '../../src/engine/ai.js';
import { applyAction } from '../../src/engine/battle.js';
import { judge } from '../../src/engine/effects/index.js';
import { Foresight } from '../../src/engine/foresight.js';
import { activeUnit, elementOf } from '../../src/engine/rules.js';
import { targetsFor } from '../../src/engine/targets.js';
import { busyField, checkSound, checkWords, visible } from './ability-kit.js';
import { act, battle, dummy, fighter, firstOf, lastOf, unit } from './combat-kit.js';

const KIT_IDS = Object.keys(KITS) as KitId[];
const own = KIT_IDS.flatMap((kit) => [KITS[kit].knack, KITS[kit].signature]);
const grownOnes = KIT_IDS.flatMap((kit) => KITS[kit].signature.grown ?? []);
const effectsOf = (effects: object[]) => JSON.stringify(effects.map((effect) => Object.entries(effect).sort(([a], [b]) => a.localeCompare(b))));

describe('every line', () => {
  it.each(KIT_IDS)('%s has three abilities and a trait of its own', (kit) => {
    const species = lastOf(kit);
    const trio = skillsFor(species);
    expect(trio.map(({ slot }) => slot)).toEqual(['knack', 'element', 'signature']);
    expect(new Set(trio.map(({ id }) => id)).size).toBe(3);
    expect(new Set(trio.map(({ effects }) => effectsOf(effects))).size).toBe(3);
    expect(traitOf(species).name).toBeTruthy();
    expect(Object.keys(TRAITS[kit].rules).length).toBeGreaterThan(0);
  });
  it('shares no ability and no trait with another line', () => {
    const skills = [...own, ...Object.values(ELEMENT_SKILLS)];
    const lists = [...skills.map(({ effects }) => effects), ...grownOnes.map(({ effects }) => effects)].map(effectsOf);
    for (const values of [skills.map(({ id }) => id), skills.map(({ name }) => name), lists]) expect(new Set(values).size).toBe(values.length);
    const traits = Object.values(TRAITS);
    for (const values of [traits.map(({ name }) => name), traits.map(({ rules }) => JSON.stringify(rules))]) expect(new Set(values).size).toBe(values.length);
  });
  it('covers 66 lines, five Wardens, and each Sleeper with its dream', () => {
    expect(new Set(SPECIES.map(({ kit }) => kit)).size).toBe(66 + SLEEPERS.length);
    expect(new Set(SLEEPER_BEASTS.map(({ kit }) => kit)).size).toBe(SLEEPERS.length);
    expect(new Set(WARDEN_BEASTS.map(({ kit }) => kit)).size).toBe(5);
    for (const { kit } of ROSTER) expect(KIT_IDS).toContain(kit);
  });
  it('grows in its last form only, and says so before', () => {
    for (const kit of KIT_IDS.filter((id) => KITS[id].signature.grown)) {
      const [young, old] = [skillsFor(firstOf(kit))[2], skillsFor(lastOf(kit))[2]];
      expect(young.grows).toBeTruthy();
      expect(old.grows).toBeNull();
      expect(old.id).toBe(young.id);
      expect(old.effects).not.toEqual(young.effects);
      expect(old.description).not.toBe(young.description);
    }
    expect(SPECIES.filter((species) => species.grown && !KITS[species.kit].signature.grown)).toEqual([]);
  });
  it('is described in short, plain sentences', () => {
    const texts = [...own, ...Object.values(ELEMENT_SKILLS), ...grownOnes, ...Object.values(TRAITS)].map(({ description }) => description);
    for (const text of texts) {
      expect(text.length).toBeLessThan(135);
      expect(text).not.toMatch(/\u2014|\.$/);
    }
  });
});

describe('what the player reads', () => {
  it.each([...own, ...Object.values(ELEMENT_SKILLS), ...grownOnes])('$description', ({ description, effects }) => {
    checkWords(description, effects);
    for (const effect of effects) if (effect.kind === 'momentum' || effect.kind === 'sap') expect(description).toContain(`${effect.amount} Momentum`);
  });
});

describe('every ability', () => {
  const cases = KIT_IDS.flatMap((kit) => ([0, 1, 2] as const).map((slot) => [kit, slot] as const));
  it.each(cases)('%s, slot %i works for a player', (kit, slot) => {
    const skill = skillsFor(lastOf(kit))[slot];
    for (let seed = 1; seed <= 6; seed++) {
      const state = busyField(kit, seed * 97);
      const { events, state: after } = act(state, { type: 'skill', skillId: skill.id, target: skill.target === 'enemy' ? 'b0' : skill.target === 'ally' ? 'a1' : 'a0' });
      expect(events[0]).toMatchObject({ t: 'move', unit: 'a0', name: skill.name, style: skill.style });
      expect(visible(events)).not.toEqual([]);
      checkSound(after, events);
    }
  });
  it.each(cases)('%s, slot %i is understood by the AI', (kit, slot) => {
    const state = busyField(kit, 5);
    const user = activeUnit(state)!;
    const skill = skillsFor(lastOf(kit))[slot];
    const targets = skill.anyone ? state.units : skill.target === 'enemy' ? targetsFor(state, user) : skill.target === 'ally' ? state.units.filter(({ side }) => side === 0) : [user];
    const plans = targets.map((target) => judge({ state, user, target, element: skill.element ?? elementOf(user), boost: 1, sight: new Foresight(state, user, true), skilled: true }, skill.effects));
    for (const { score, damage } of plans) expect(Number.isFinite(score) && Number.isFinite(damage)).toBe(true);
    expect(Math.max(...plans.map(({ score }) => score))).toBeGreaterThan(0);
    const before = structuredClone(state);
    for (const { target } of targets.map((each) => ({ target: each.id }))) {
      const action: BattleAction = { type: 'skill', skillId: skill.id, target };
      user.intent = { action, danger: 'low' };
      expect(resolveIntent(state, user, 'elite')).toEqual(action);
    }
    user.intent = null;
    expect(state).toEqual(before);
  });
  it.each(KIT_IDS)('%s can be played by an enemy through a whole battle', (kit) => {
    for (const grade of ['wild', 'trainer', 'elite', 'boss'] as const) {
      const species = lastOf(kit);
      let state = battle([dummy(500), dummy(400), dummy(300)], [fighter(species, { spd: 900 }), fighter(firstOf(kit), { spd: 350 }), dummy(1, { role: 'Support' })], { ai: grade, seed: 23 });
      for (let turns = 0; turns < 24 && state.winner === null; turns++) {
        const actor = activeUnit(state)!;
        const { action } = chooseIntent(state, actor, 'elite', 0);
        state = applyAction(state, 0, action).state;
      }
      expect(state.round).toBeGreaterThan(2);
    }
  });
  it(`sleeps until level ${SIGNATURE_LEVEL} when it is a signature`, () => {
    const known = (level: number) => unit(battle([fighter('Slagbuck', { level })], [dummy()]), 'a0').skills.length;
    expect([known(SIGNATURE_LEVEL - 1), known(SIGNATURE_LEVEL)]).toEqual([2, 3]);
  });
});
