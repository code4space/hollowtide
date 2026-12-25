import type { ConditionId, Element, MoveStyle, SkillTarget, StatusKind, WeatherId } from '@hollowtide/contracts';

// Others are the foes beside the target
export type Receiver = 'target' | 'self' | 'team' | 'foes' | 'others';
export interface PerFoe { status: StatusKind; by: number }
export interface HitEffect {
  kind: 'hit'; power: number; to?: 'foes'; hits?: number; critBonus?: number; guardDamage?: number; ignoreDefence?: number; piercing?: boolean;
  bonus?: { when: StatusKind | 'wounded' | 'drawn'; by: number }; perFoe?: PerFoe;
  // Shares of the damage dealt
  drain?: number; splash?: number;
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
  | { kind: 'heal'; share: number; to: Receiver; spills?: boolean; perFoe?: PerFoe }
  | { kind: 'restore'; share: number; to: Receiver }
  | { kind: 'barrier'; scale: number; to: Receiver; perFoe?: PerFoe }
  | { kind: 'mend'; guard: number; to: Receiver }
  | { kind: 'cure'; to: Receiver }
  | { kind: 'strip' }
  | { kind: 'steal'; what: 'boon' | 'barrier' }
  | { kind: 'devour' }
  | { kind: 'ready'; to?: 'target'; power?: number; crit?: boolean; guard?: number; hits?: number; burns?: boolean }
  | { kind: 'momentum'; amount: number }
  | { kind: 'sap'; amount: number }
  | { kind: 'refresh'; turns: number; to: Receiver }
  | { kind: 'hurry'; to: 'target' | 'self' }
  | { kind: 'delay' }
  | { kind: 'weather'; id: WeatherId | null }
  | { kind: 'taunt' } | { kind: 'lure' } | { kind: 'hide' } | { kind: 'cover' };
export type EffectKind = SkillEffect['kind'];

export interface Skill {
  id: string; name: string; description: string; target: SkillTarget; cooldown: number; style: MoveStyle; element: Element | null; effects: SkillEffect[];
}
export interface GrownClause { text: string; description: string; effects: SkillEffect[]; target: SkillTarget }
export interface Kit { knack: Skill; signature: Skill & { grown?: GrownClause } }

type Shape = [target: SkillTarget, style: MoveStyle, cooldown: number];
export const skill = (id: string, name: string, description: string, [target, style, cooldown]: Shape, element: Element | null, ...effects: SkillEffect[]): Skill =>
  ({ id, name, description, target, style, cooldown, element, effects });
// The last form of a line adds to its signature
export const grows = (base: Skill, text: string, ...extra: SkillEffect[]): Kit['signature'] =>
  ({ ...base, grown: { text, description: `${base.description}. ${text}`, effects: [...base.effects, ...extra], target: base.target } });
export const becomes = (base: Skill, text: string, description: string, effects: SkillEffect[], target = base.target): Kit['signature'] =>
  ({ ...base, grown: { text, description, effects, target } });
