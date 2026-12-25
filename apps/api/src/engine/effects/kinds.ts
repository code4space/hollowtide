import type { EffectKind, Receiver, SkillEffect } from '../../content/effects.js';
import type { Element } from '@hollowtide/contracts';
import type { Foresight } from '../foresight.js';
import { alive, foesOf, nextMate, weakestOf } from '../rules.js';
import type { BattleState, Scene, Unit } from '../types.js';

export interface Cast { scene: Scene; user: Unit; target: Unit; element: Element; boost: number; name: string; dodged: boolean }
// The same action, only thought about
export interface Plan { state: BattleState; user: Unit; target: Unit; element: Element; boost: number; sight: Foresight }
export interface Worth { score: number; damage: number }
export type EffectOf<K extends EffectKind> = Extract<SkillEffect, { kind: K }>;
// Worth is in shares of a health bar
export interface Rule<K extends EffectKind> { apply: (cast: Cast, effect: EffectOf<K>) => void; worth: (plan: Plan, effect: EffectOf<K>) => Worth | number }

const some = (unit?: Unit) => (unit ? [unit] : []);
export function receivers(state: BattleState, { user, target }: Pick<Cast, 'user' | 'target'>, to: Receiver): Unit[] {
  switch (to) {
    case 'self': return [user];
    case 'target': return [target];
    case 'team': return alive(state, user.side);
    case 'foes': return foesOf(state, user);
    case 'others': return foesOf(state, user).filter((foe) => foe !== target);
    case 'next': return some(nextMate(state, user));
    case 'weakest': return some(weakestOf(alive(state, user.side)));
  }
}
// A slipped hit takes its other effects with it
export const reached = ({ scene, user, target, dodged }: Cast, to: Receiver): Unit[] =>
  receivers(scene.state, { user, target }, to).filter((unit) => unit.hp > 0 && !(dodged && unit === target && target.side !== user.side));

export const sum = (units: Unit[], value: (unit: Unit) => number) => units.reduce((total, unit) => total + value(unit), 0);
export const missing = (unit: Unit) => 1 - unit.hp / unit.maxHp;
