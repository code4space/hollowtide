import { describe, expect, it } from 'vitest';
import type { BattleAction } from '@hollowtide/contracts';
import { CONDITIONS, FUSE_GROWS } from '../../src/content/conditions.js';
import type { SkillEffect } from '../../src/content/effects.js';
import { KITS } from '../../src/content/kits.js';
import { ROSTER, type KitId } from '../../src/content/roster.js';
import { ELEMENT_SKILLS, SIGNATURE_LEVEL, skillsFor } from '../../src/content/skills.js';
import { SPECIES, WARDEN_BEASTS } from '../../src/content/species.js';
import { TRAITS, traitOf } from '../../src/content/traits.js';
import { chooseIntent, resolveIntent } from '../../src/engine/ai.js';
import { applyAction } from '../../src/engine/battle.js';
import { SIDE_HIT } from '../../src/engine/damage.js';
import { judge } from '../../src/engine/effects/index.js';
import { Foresight } from '../../src/engine/foresight.js';
import { activeUnit, elementOf } from '../../src/engine/rules.js';
import { targetsFor } from '../../src/engine/targets.js';
import type { Grade } from '../../src/engine/types.js';
import { act, battle, condition, dummy, fighter, firstOf, lastOf, unit } from './combat-kit.js';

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
  it('covers 52 lines and five Wardens', () => {
    expect(new Set(SPECIES.map(({ kit }) => kit)).size).toBe(52);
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
      expect(text).not.toMatch(/—|\.$/);
    }
  });
});

const percent = (value: number) => Math.round(value * 100);
interface Numbers { told: number[]; allowed: number[] }
const exactly = (...values: number[]): Numbers => ({ told: values.map(percent), allowed: values.map(percent) });
const within = (effects: SkillEffect[]): Numbers => {
  const inner = effects.map(numbersIn);
  return { told: inner.flatMap(({ told }) => told), allowed: inner.flatMap(({ allowed }) => allowed) };
};
// Told are the numbers a player must be able to read
function numbersIn(effect: SkillEffect): Numbers {
  switch (effect.kind) {
    case 'hit': {
      const told = [effect.power, effect.bonus?.by, effect.perFoe?.by, effect.perHeld, effect.drain, effect.ignoreDefence, effect.ignoresIfDrawn].flatMap((value) => (value ? [percent(value)] : []));
      return { told, allowed: told };
    }
    case 'condition': {
      const amount = percent(effect.amount ?? CONDITIONS[effect.id].amount);
      const grows = effect.id === 'fuse' ? [percent(FUSE_GROWS)] : [];
      return { told: [...(effect.amount && amount !== 100 ? [amount] : []), ...grows], allowed: [amount, ...grows] };
    }
    case 'heal': case 'restore': case 'recoil': {
      const told = [effect.share, 'perFoe' in effect ? effect.perFoe?.by : 0, 'perHeld' in effect ? effect.perHeld : 0].flatMap((value) => (value ? [percent(value)] : []));
      return { told, allowed: told };
    }
    case 'status': return { told: effect.chance < 1 ? [percent(effect.chance)] : [], allowed: [percent(effect.chance)] };
    case 'assist': return { told: [percent(effect.power), percent(effect.ifMarked)], allowed: [percent(effect.power), percent(effect.ifMarked)] };
    case 'douse': return { told: [percent(effect.power)], allowed: [percent(effect.power)] };
    case 'barrier': return { told: effect.perFoe ? [percent(effect.perFoe.by)] : [], allowed: effect.perFoe ? [percent(effect.perFoe.by)] : [] };
    case 'ready': return { told: effect.power && effect.power !== 1 ? [percent(effect.power)] : [], allowed: [percent(effect.power ?? 0), ...(effect.hits ? [percent(SIDE_HIT)] : [])] };
    case 'tie': return exactly(effect.share);
    case 'give': return exactly(...(effect.share < 1 ? [effect.share] : []));
    case 'glass': return exactly(effect.share, effect.scale);
    case 'roll': return exactly(effect.by, effect.upTo);
    case 'storm': return exactly(effect.power);
    case 'later': return within(effect.effects);
    case 'snuff': return within(effect.gives);
    default: return { told: [], allowed: [] };
  }
}
describe('what the player reads', () => {
  it.each([...own, ...Object.values(ELEMENT_SKILLS), ...grownOnes])('$description', ({ description, effects }) => {
    const written = [...description.matchAll(/(\d+)%/g)].map(([, value]) => Number(value));
    const numbers = effects.map(numbersIn);
    for (const value of written) expect(numbers.flatMap(({ allowed }) => allowed)).toContain(value);
    for (const value of numbers.flatMap(({ told }) => told)) expect(written).toContain(value);
    for (const effect of effects) if (effect.kind === 'momentum' || effect.kind === 'sap') expect(description).toContain(`${effect.amount} Momentum`);
  });
});

// Everything that could matter is on the field
function busyField(kit: KitId, seed: number, side: 0 | 1 = 0, ai: Grade | null = null) {
  const strong = (spd: number) => ({ stats: { hp: 1500, atk: 300, def: 250, spd } });
  const team = [fighter(lastOf(kit), strong(900)), dummy(0, { ...strong(800), role: 'Support' }), dummy(0, { ...strong(700), role: 'Tanker' })];
  const foes = [dummy(0, strong(3)), dummy(0, strong(2)), dummy(0, strong(1))];
  const state = battle(side === 0 ? team : foes, side === 0 ? foes : team, { seed, ai });
  const [mine, theirs] = side === 0 ? ['a', 'b'] : ['b', 'a'];
  for (const each of state.units) each.hp = 1000;
  Object.assign(unit(state, `${mine}1`), { status: { kind: 'poison', turns: 3 }, conditions: [condition('defDown', 0.3)], wounds: [[101, 900]], guard: 1 });
  Object.assign(unit(state, `${theirs}0`), { status: { kind: 'burn', turns: 3 }, conditions: [condition('atkUp', 0.3)], barrier: 300, barrierRound: 9 });
  unit(state, `${theirs}1`).status = { kind: 'poison', turns: 3 };
  state.momentum = [40, 40];
  return state;
}

describe('every ability', () => {
  const cases = KIT_IDS.flatMap((kit) => ([0, 1, 2] as const).map((slot) => [kit, slot] as const));
  it.each(cases)('%s, slot %i works for a player', (kit, slot) => {
    const skill = skillsFor(lastOf(kit))[slot];
    for (let seed = 1; seed <= 6; seed++) {
      const state = busyField(kit, seed * 97);
      const { events, state: after } = act(state, { type: 'skill', skillId: skill.id, target: skill.target === 'enemy' ? 'b0' : skill.target === 'ally' ? 'a1' : 'a0' });
      expect(events[0]).toMatchObject({ t: 'move', unit: 'a0', name: skill.name, style: skill.style });
      const quiet = ['move', 'turn', 'round', 'tick', 'skip', 'recover'];
      expect(events.filter(({ t }) => !quiet.includes(t)).length).toBeGreaterThan(0);
      expect(after.units.every(({ hp, maxHp, barrier, guard, maxGuard, conditions }) => [hp, barrier, guard, ...conditions.map(({ stock = 0 }) => stock)].every(Number.isInteger) && hp >= 0 && hp <= maxHp && guard <= maxGuard)).toBe(true);
    }
  });
  it.each(cases)('%s, slot %i is understood by the AI', (kit, slot) => {
    const state = busyField(kit, 5);
    const user = activeUnit(state)!;
    const skill = skillsFor(lastOf(kit))[slot];
    const targets = skill.anyone ? state.units : skill.target === 'enemy' ? targetsFor(state, user) : skill.target === 'ally' ? state.units.filter(({ side }) => side === 0) : [user];
    const plans = targets.map((target) => judge({ state, user, target, element: skill.element ?? elementOf(user), boost: 1, sight: new Foresight(state, user, true) }, skill.effects));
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
