import type { ConditionId, Element, MoveStyle, SkillTarget, StatusKind, SummonId, WeatherId } from '@hollowtide/contracts';

// Others are the foes beside the target, next is the teammate whose turn comes first
export type Receiver = 'target' | 'self' | 'team' | 'foes' | 'others' | 'next' | 'weakest';

// For each one its user has put by
export interface PerStack { of: ConditionId; by: number }
export interface PerFoe { status: StatusKind; by: number }
export interface HitEffect {
  kind: 'hit'; power: number; to?: 'foes'; hits?: number; critBonus?: number; guardDamage?: number; ignoreDefence?: number; piercing?: boolean;
  // Risen means it tipped over before
  bonus?: { when: StatusKind | 'wounded' | 'drawn' | 'risen'; by: number }; perFoe?: PerFoe;
  // For each effect it has swallowed
  perHeld?: number;
  perStack?: PerStack;
  // How often its roll counts
  roll?: number;
  // Shares of the damage dealt
  drain?: number; splash?: number; splashInWeather?: boolean;
  // Share ignored while drawn, critical too
  ignoresIfDrawn?: number;
  sureIfMarked?: boolean;
  uses?: 'def'; hitsIfFaster?: number; spendsBarrier?: boolean;
  // What stored extra hits gain from its training
  side?: number;
  // The most it takes, as a share of the target's full health
  most?: number;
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
  | { kind: 'pass'; to?: 'team' }
  | { kind: 'heal'; share: number; to: Receiver; spills?: boolean; perFoe?: PerFoe; perHeld?: number; perStack?: PerStack }
  // Ties the target to the weakest other
  | { kind: 'tie'; share: number; turns: number }
  | { kind: 'restore'; share: number; to: Receiver }
  | { kind: 'barrier'; scale: number; to: Receiver; perFoe?: PerFoe; perStack?: PerStack }
  | { kind: 'mend'; guard: number; to: Receiver }
  | { kind: 'cure'; to: Receiver }
  | { kind: 'strip'; to?: 'foes' }
  | { kind: 'steal'; what: 'boon' | 'barrier' }
  | { kind: 'devour' }
  // Hands a boon of a foe on to the weakest teammate
  | { kind: 'swallow'; hands?: true } | { kind: 'release' }
  // Puts by, and uses up, what only its user can count
  | { kind: 'gather'; id: ConditionId; by: number; upTo: number } | { kind: 'spend'; id: ConditionId }
  // Everything bad goes under ground and grows clover
  | { kind: 'bury'; to: 'target' | 'team' }
  // Asleep on purpose, until its next turn
  | { kind: 'nap' }
  // What the team lost falls on the foes
  | { kind: 'repay'; share: number }
  // One of them happens, never the same twice
  | { kind: 'mishap'; ways: SkillEffect[] }
  // The battery goes back to the team
  | { kind: 'discharge' }
  // Raises a barrier and hands all of it over
  | { kind: 'give'; scale: number; share: number; to: 'target' | 'team' }
  // Scale is a share of max HP
  | { kind: 'glass'; share: number; scale: number; turns: number }
  | { kind: 'roll'; by: number; upTo: number }
  | { kind: 'storm'; power: number }
  | { kind: 'later'; style: MoveStyle; element?: Element; effects: SkillEffect[] }
  // Puts a status out, and gains from it
  | { kind: 'snuff'; status: StatusKind; gives: SkillEffect[] }
  | { kind: 'ready'; to?: 'target' | 'team'; power?: number; crit?: boolean; guard?: number; hits?: number; burns?: boolean; seeks?: boolean }
  | { kind: 'momentum'; amount: number }
  | { kind: 'sap'; amount: number }
  | { kind: 'refresh'; turns: number; to: Receiver }
  | { kind: 'hurry'; to: 'target' | 'self' | 'next' | 'team' }
  | { kind: 'delay'; to?: 'foes' }
  // Keeps only extends weather already up
  | { kind: 'weather'; id: WeatherId | null; keeps?: number }
  | { kind: 'taunt' } | { kind: 'lure' } | { kind: 'hide' } | { kind: 'cover' }
  // Shots at random foes, the first at the target. Strays avoid it
  | { kind: 'volley'; power: number; shots: number; critBonus?: number; strays?: true }
  | { kind: 'summon'; id: SummonId; rounds: number; boost?: number }
  // Teammates repeat their last skill, weaker
  | { kind: 'encore'; share: number; to?: 'target' }
  // Without anyone fallen it does the rest instead
  | { kind: 'revive'; share: number; otherwise: SkillEffect[] }
  // Boons of all foes and burdens of the team, all at once
  | { kind: 'feast' }
  // What a status still had to do happens now
  | { kind: 'ripen'; status: 'poison' | 'burn'; boost?: number }
  // One more turn once the target has fallen
  | { kind: 'again' }
  // Only takes Guard
  | { kind: 'chip'; guard: number }
  // A share of max HP, however strong anybody is
  | { kind: 'crush'; share: number; to?: 'foes' }
  // Everyone strikes the target, on the captain's word
  | { kind: 'muster'; power: number }
  // Nobody drops below 1 HP until their next turn
  | { kind: 'anchor'; to: 'self' | 'team' };
export type EffectKind = SkillEffect['kind'];
// Some effects hold others until later
function insideOf(effect: SkillEffect): SkillEffect[] {
  switch (effect.kind) {
    case 'later': return effect.effects;
    case 'snuff': return effect.gives;
    case 'revive': return effect.otherwise;
    case 'mishap': return effect.ways;
    default: return [];
  }
}
export const unfolded = (effects: SkillEffect[]): SkillEffect[] => effects.flatMap((effect) => [effect, ...unfolded(insideOf(effect))]);

export interface Skill {
  id: string; name: string; description: string; target: SkillTarget; cooldown: number; style: MoveStyle; element: Element | null; effects: SkillEffect[];
  // Aims at friend and foe alike
  anyone?: true;
}
export interface GrownClause { text: string; description: string; effects: SkillEffect[]; target: SkillTarget }
export interface Kit { knack: Skill; signature: Skill & { grown?: GrownClause }; ultimate: Skill }

type Shape = [target: SkillTarget, style: MoveStyle, cooldown: number];
export const skill = (id: string, name: string, description: string, [target, style, cooldown]: Shape, element: Element | null, ...effects: SkillEffect[]): Skill =>
  ({ id, name, description, target, style, cooldown, element, effects });
// The one move of a family that needs a full bar
export const ultimate = (id: string, name: string, description: string, target: SkillTarget, element: Element | null, ...effects: SkillEffect[]): Skill =>
  ({ id, name, description, target, style: 'ultimate', cooldown: 0, element, effects });
export const forAnyone = (base: Skill): Skill => ({ ...base, anyone: true });
// The last form of a line adds to its signature
export const grows = (base: Skill, text: string, ...extra: SkillEffect[]): Kit['signature'] =>
  ({ ...base, grown: { text, description: `${base.description}. ${text}`, effects: [...base.effects, ...extra], target: base.target } });
export const becomes = (base: Skill, text: string, description: string, effects: SkillEffect[], target = base.target): Kit['signature'] =>
  ({ ...base, grown: { text, description, effects, target } });
