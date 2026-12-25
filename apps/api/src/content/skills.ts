import type { Element, ItemId, Role, SkillSlot, StatusKind } from '@hollowtide/contracts';
import type { Skill, SkillEffect } from './effects.js';
import { KITS } from './kits.js';
import type { KitId } from './roster.js';
import { TRAITS } from './traits.js';

export type { HitEffect, Receiver, SkillEffect } from './effects.js';
// Grows is what the last form adds, null once it has it
export interface SkillDef extends Skill { slot: SkillSlot; grows: string | null }

export const MAX_SKILL_RANK = 5;
export const RANK_BONUS = 0.08;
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
export const statusOfElement = (element: Element): StatusKind | undefined =>
  ELEMENT_SKILLS[element].effects.flatMap((effect) => (effect.kind === 'status' ? [effect.status] : []))[0];

export const PASSIVES: Record<Role, { name: string; description: string }> = {
  Tanker: { name: 'Hard Skin', description: 'Takes 25% less damage' },
  Combat: { name: 'Critical', description: 'Weakness hits deal 15% more damage' },
  Support: { name: 'Self Recover', description: 'Restores 5% HP at the start of its turn' },
};

export const FINISHERS: Record<Role, { name: string; description: string; effects: SkillEffect[] }> = {
  Tanker: {
    name: 'Bulwark Slam', description: 'Heavy hit that chips 2 Guard and shields the whole team',
    effects: [{ kind: 'hit', power: 1.8, guardDamage: 2 }, { kind: 'barrier', scale: 1.2, to: 'team' }],
  },
  Combat: { name: 'Overdrive', description: 'Massive hit that ignores half of the target defence', effects: [{ kind: 'hit', power: 2.8, ignoreDefence: 0.5 }] },
  Support: { name: 'Second Dawn', description: 'Heals the whole team by 30% and cures it', effects: [{ kind: 'heal', share: 0.3, to: 'team' }, { kind: 'cure', to: 'team' }] },
};

export const ITEMS: Record<ItemId, { name: string; description: string }> = {
  brew: { name: 'Reckless Brew', description: 'Turn 40% of your defence into attack for 2 rounds' },
  anchor: { name: 'Anchor Cord', description: 'Cannot drop below 1 HP until your next turn' },
  fog: { name: 'Fog Jar', description: '50% dodge chance until your next turn' },
  secondWind: { name: 'Second Wind', description: 'Act one more time this turn' },
  balm: { name: 'Saltbalm', description: 'Heal all teammates by 15%' },
  ward: { name: 'Coral Ward', description: 'Give all teammates a barrier' },
};
export const ROLE_ITEMS: Record<Role, ItemId[]> = { Tanker: ['brew', 'anchor'], Combat: ['fog', 'secondWind'], Support: ['balm', 'ward'] };

// The same item can be carried twice
export function without(items: ItemId[], gone: ItemId[]): ItemId[] {
  const left = [...items];
  for (const item of gone) if (left.includes(item)) left.splice(left.indexOf(item), 1);
  return left;
}
export function itemsOf({ role, kit }: { role: Role; kit: KitId }, used: ItemId[] = []): ItemId[] {
  const { item } = TRAITS[kit].rules;
  return without(item ? [...ROLE_ITEMS[role], item] : ROLE_ITEMS[role], used);
}

export interface Skilled { role: Role; elements: Element[]; kit: KitId; grown: boolean }
export type SkillTrio = [knack: SkillDef, element: SkillDef, signature: SkillDef];
const trios = new Map<string, SkillTrio>();
function buildTrio({ elements, kit, grown }: Skilled): SkillTrio {
  const { knack, signature: { grown: clause, ...signature } } = KITS[kit];
  const { text, ...full } = clause ?? { text: null };
  return [
    { ...knack, slot: 'knack', grows: null },
    { ...ELEMENT_SKILLS[elements[1] ?? elements[0]!], slot: 'element', grows: null },
    grown ? { ...signature, ...full, slot: 'signature', grows: null } : { ...signature, slot: 'signature', grows: text },
  ];
}
export function skillsFor(creature: Skilled): SkillTrio {
  const key = `${creature.kit}:${creature.grown}:${creature.elements.join()}`;
  const trio = trios.get(key) ?? buildTrio(creature);
  trios.set(key, trio);
  return trio;
}
export const knownSkills = (creature: Skilled & { level: number }): SkillDef[] => skillsFor(creature).slice(0, creature.level >= SIGNATURE_LEVEL ? 3 : 2);
