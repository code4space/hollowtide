import type { Element, Role, SkillSlot, StatusKind } from '@hollowtide/contracts';
import { unfolded, type Skill, type SkillEffect } from './effects.js';
import { KITS } from './kits.js';
import type { KitId } from './roster.js';

export type { HitEffect, Receiver, SkillEffect } from './effects.js';
// Grows is what the last form adds, null once it has it
export interface SkillDef extends Skill { slot: SkillSlot; grows: string | null }

export const MAX_SKILL_RANK = 5;
export const RANK_BONUS = 0.08;
// Each rank of any skill lifts the ultimate as well
export const ULTIMATE_PER_RANK = 0.03;
export const trainingOf = (skills: { rank: number }[]) => 1 + skills.reduce((sum, { rank }) => sum + rank - 1, 0) * ULTIMATE_PER_RANK;
export const SIGNATURE_LEVEL = 5;

const elemental = (id: string, element: Element, name: string, description: string, ...effects: SkillEffect[]): Skill =>
  ({ id, name, description, target: 'enemy', cooldown: 2, style: 'ranged', element, effects });
const inflict = (status: StatusKind, chance: number): SkillEffect => ({ kind: 'status', status, chance, to: 'target' });

export const ELEMENT_SKILLS: Record<Element, Skill> = {
  tide: elemental('riptideCoil', 'tide', 'Riptide Coil', 'Wash away barriers and one helpful effect, then hit for 140%', { kind: 'strip' }, { kind: 'hit', power: 1.4 }),
  ember: elemental('kindlebrand', 'ember', 'Kindlebrand', 'A 130% hit with a 90% chance to burn', { kind: 'hit', power: 1.3 }, inflict('burn', 0.9)),
  bloom: elemental('sapLash', 'bloom', 'Sap Lash', 'A 135% hit that restores HP equal to 40% of the damage', { kind: 'hit', power: 1.35, drain: 0.4 }),
  gale: elemental('squallDive', 'gale', 'Squall Dive', 'A 140% hit with a much higher critical chance', { kind: 'hit', power: 1.4, critBonus: 0.35 }),
  stone: elemental('screeFall', 'stone', 'Scree Fall', 'A 140% hit that chips 1 more Guard', { kind: 'hit', power: 1.4, guardDamage: 1 }),
  spark: elemental('arcLash', 'spark', 'Arc Lash', 'A 130% hit that shocks', { kind: 'hit', power: 1.3 }, inflict('shock', 1)),
  frost: elemental('rimebite', 'frost', 'Rimebite', 'A 130% hit with an 80% chance to chill', { kind: 'hit', power: 1.3 }, inflict('chill', 0.8)),
  venom: elemental('murkNeedle', 'venom', 'Murk Needle', 'A 115% hit that poisons', { kind: 'hit', power: 1.15 }, inflict('poison', 1)),
  gloom: elemental('dreamSnare', 'gloom', 'Dream Snare', 'A 115% hit with a 45% chance to put to sleep', { kind: 'hit', power: 1.15 }, inflict('sleep', 0.45)),
  lumen: elemental('daystarLance', 'lumen', 'Daystar Lance', 'A 135% hit that Marks: the target takes 25% more damage for 2 turns', { kind: 'hit', power: 1.35 }, { kind: 'condition', id: 'marked', turns: 2, to: 'target' }),
};
// The same status for everybody, and something of the role on top
const TWISTS: Record<Role, { text: string; twist: (effects: SkillEffect[]) => SkillEffect[] }> = {
  Tanker: { text: 'Raises a thin barrier', twist: (effects) => [...effects, { kind: 'barrier', scale: 0.7, to: 'self' }] },
  Combat: { text: 'A critical hit is 15% more likely', twist: (effects) => effects.map((effect) => (effect.kind === 'hit' ? { ...effect, critBonus: (effect.critBonus ?? 0) + 0.15 } : effect)) },
  Support: { text: 'Restores 7% HP to the weakest teammate', twist: (effects) => [...effects, { kind: 'heal', share: 0.07, to: 'weakest' }] },
};
export function elementSkill(element: Element, role: Role): Skill {
  const { description, effects, ...skill } = ELEMENT_SKILLS[element];
  const { text, twist } = TWISTS[role];
  return { ...skill, description: `${description}. ${text}`, effects: twist(effects) };
}
export const statusOfElement = (element: Element): StatusKind | undefined =>
  ELEMENT_SKILLS[element].effects.flatMap((effect) => (effect.kind === 'status' ? [effect.status] : []))[0];

const PASSIVE_RULES: Record<Role, { name: string; share: number; describe: (percent: string) => string }> = {
  Tanker: { name: 'Hard Skin', share: 0.25, describe: (n) => `Takes ${n} less damage` },
  Combat: { name: 'Critical', share: 0.15, describe: (n) => `Weakness hits deal ${n} more damage` },
  Support: { name: 'Self Recover', share: 0.05, describe: (n) => `Restores ${n} HP at the start of its turn` },
};
// Stronger is what stars and mastery add, as a share of it
export const passiveShare = (role: Role, stronger = 0) => PASSIVE_RULES[role].share * (1 + stronger);
export function passiveOf(role: Role, stronger = 0): { name: string; description: string } {
  const { name, describe } = PASSIVE_RULES[role];
  return { name, description: describe(`${Math.round(passiveShare(role, stronger) * 1000) / 10}%`) };
}
export const PASSIVES: Record<Role, { name: string; description: string }> = { Tanker: passiveOf('Tanker'), Combat: passiveOf('Combat'), Support: passiveOf('Support') };

export interface Skilled { role: Role; elements: Element[]; kit: KitId; grown: boolean }
// Alike in everything its abilities depend on
export const kindOf = ({ kit, role, grown, elements }: Skilled) => `${kit}:${role}:${grown}:${elements.join()}`;
// Reads the abilities of a kind once, for weighing many teams
export function oncePerKind<Known>(read: (creature: Skilled & { level: number }) => Known) {
  const [byKind, byCreature] = [new Map<string, Known>(), new WeakMap<object, Known>()];
  return (creature: Skilled & { level: number }): Known => {
    const seen = byCreature.get(creature);
    if (seen !== undefined) return seen;
    const key = `${kindOf(creature)}:${knowsAll(creature)}`;
    const known = byKind.get(key) ?? read(creature);
    byKind.set(key, known);
    byCreature.set(creature, known);
    return known;
  };
}
export type SkillTrio = [knack: SkillDef, element: SkillDef, signature: SkillDef];
const trios = new Map<string, SkillTrio>();
function buildTrio({ role, elements, kit, grown }: Skilled): SkillTrio {
  const { knack, signature: { grown: clause, ...signature } } = KITS[kit];
  const { text, ...full } = clause ?? { text: null };
  return [
    { ...knack, slot: 'knack', grows: null },
    { ...elementSkill(elements[1] ?? elements[0]!, role), slot: 'element', grows: null },
    grown ? { ...signature, ...full, slot: 'signature', grows: null } : { ...signature, slot: 'signature', grows: text },
  ];
}
export function skillsFor(creature: Skilled): SkillTrio {
  const key = kindOf(creature);
  const trio = trios.get(key) ?? buildTrio(creature);
  trios.set(key, trio);
  return trio;
}
export const ultimateOf = ({ kit }: Pick<Skilled, 'kit'>): Skill => KITS[kit].ultimate;
export const knowsAll = ({ level }: { level: number }) => level >= SIGNATURE_LEVEL;
export const knownSkills = (creature: Skilled & { level: number }): SkillDef[] => skillsFor(creature).slice(0, knowsAll(creature) ? 3 : 2);
const BLOWS: SkillEffect['kind'][] = ['hit', 'volley', 'douse', 'storm'];
// Elements it can really hit with
export const strikesOf = oncePerKind((creature): Element[] => {
  const own = creature.elements[0]!;
  const moves = [...knownSkills(creature), ultimateOf(creature)].filter(({ effects }) => unfolded(effects).some(({ kind }) => BLOWS.includes(kind)));
  return [...new Set([own, ...moves.map(({ element }) => element ?? own)])];
});
