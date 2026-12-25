import type { ConditionId, Element, MoveStyle, SkillTarget, StatusKind, WeatherId } from '@hollowtide/contracts';

// Others are the foes beside the target, next is the teammate whose turn comes first
export type Receiver = 'target' | 'self' | 'team' | 'foes' | 'others' | 'next' | 'weakest';
export interface PerFoe { status: StatusKind; by: number }
export interface HitEffect {
  kind: 'hit'; power: number; to?: 'foes'; hits?: number; critBonus?: number; guardDamage?: number; ignoreDefence?: number; piercing?: boolean;
  // Risen means it tipped over before
  bonus?: { when: StatusKind | 'wounded' | 'drawn' | 'risen'; by: number }; perFoe?: PerFoe;
  // For each effect it has swallowed
  perHeld?: number;
  // How often its roll counts
  roll?: number;
  // Shares of the damage dealt
  drain?: number; splash?: number; splashInWeather?: boolean;
  // Share ignored while drawn, critical too
  ignoresIfDrawn?: number;
  sureIfMarked?: boolean;
  uses?: 'def'; hitsIfFaster?: number; spendsBarrier?: boolean;
}
export interface ConditionEffect {
  kind: 'condition'; id: ConditionId; to: Receiver;
  // Zero lasts until the user's next turn
  turns: number; amount?: number;
  // Slows whoever hits, stores a critical after a slip, sees through evasion
  slows?: boolean; readies?: boolean; keen?: boolean;
}
export type SkillEffect =
  | HitEffect | ConditionEffect
  | { kind: 'assist'; power: number; ifMarked: number }
  | { kind: 'recoil'; share: number }
  | { kind: 'status'; status: StatusKind; chance: number; to: Receiver }
  | { kind: 'spread'; status: StatusKind; from: 'target' | 'any' }
  | { kind: 'douse'; status: StatusKind; power: number }
  | { kind: 'pass' }
  | { kind: 'heal'; share: number; to: Receiver; spills?: boolean; perFoe?: PerFoe; perHeld?: number }
  // Ties the target to the weakest other
  | { kind: 'tie'; share: number; turns: number }
  | { kind: 'restore'; share: number; to: Receiver }
  | { kind: 'barrier'; scale: number; to: Receiver; perFoe?: PerFoe }
  | { kind: 'mend'; guard: number; to: Receiver }
  | { kind: 'cure'; to: Receiver }
  | { kind: 'strip' }
  | { kind: 'steal'; what: 'boon' | 'barrier' }
  | { kind: 'devour' }
  | { kind: 'swallow' } | { kind: 'release' }
  // Raises a barrier and hands all of it over
  | { kind: 'give'; scale: number; share: number; to: 'target' | 'team' }
  // Scale is a share of max HP
  | { kind: 'glass'; share: number; scale: number; turns: number }
  | { kind: 'roll'; by: number; upTo: number }
  | { kind: 'storm'; power: number }
  | { kind: 'later'; style: MoveStyle; effects: SkillEffect[] }
  // Puts a status out, and gains from it
  | { kind: 'snuff'; status: StatusKind; gives: SkillEffect[] }
  | { kind: 'ready'; to?: 'target'; power?: number; crit?: boolean; guard?: number; hits?: number; burns?: boolean }
  | { kind: 'momentum'; amount: number }
  | { kind: 'sap'; amount: number }
  | { kind: 'refresh'; turns: number; to: Receiver }
  | { kind: 'hurry'; to: 'target' | 'self' | 'next' | 'team' }
  | { kind: 'delay' }
  // Keeps only extends weather already up
  | { kind: 'weather'; id: WeatherId | null; keeps?: number }
  | { kind: 'taunt' } | { kind: 'lure' } | { kind: 'hide' } | { kind: 'cover' };
export type EffectKind = SkillEffect['kind'];
// Some effects hold others until later
export const unfolded = (effects: SkillEffect[]): SkillEffect[] =>
  effects.flatMap((effect) => [effect, ...unfolded(effect.kind === 'later' ? effect.effects : effect.kind === 'snuff' ? effect.gives : [])]);

export interface Skill {
  id: string; name: string; description: string; target: SkillTarget; cooldown: number; style: MoveStyle; element: Element | null; effects: SkillEffect[];
  // Aims at friend and foe alike
  anyone?: true;
}
export interface GrownClause { text: string; description: string; effects: SkillEffect[]; target: SkillTarget }
export interface Kit { knack: Skill; signature: Skill & { grown?: GrownClause } }

type Shape = [target: SkillTarget, style: MoveStyle, cooldown: number];
export const skill = (id: string, name: string, description: string, [target, style, cooldown]: Shape, element: Element | null, ...effects: SkillEffect[]): Skill =>
  ({ id, name, description, target, style, cooldown, element, effects });
export const forAnyone = (base: Skill): Skill => ({ ...base, anyone: true });
// The last form of a line adds to its signature
export const grows = (base: Skill, text: string, ...extra: SkillEffect[]): Kit['signature'] =>
  ({ ...base, grown: { text, description: `${base.description}. ${text}`, effects: [...base.effects, ...extra], target: base.target } });
export const becomes = (base: Skill, text: string, description: string, effects: SkillEffect[], target = base.target): Kit['signature'] =>
  ({ ...base, grown: { text, description, effects, target } });
