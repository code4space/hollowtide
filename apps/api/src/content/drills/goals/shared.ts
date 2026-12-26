import type { BattleAction, DrillPage } from '@hollowtide/contracts';
import type { Ask, Blow, Field, Told } from '../types.js';
import { attack, use } from '../types.js';

export interface Hinted { hint: DrillPage }
export const sum = (list: number[]) => list.reduce((total, one) => total + one, 0);
export const mostOf = <T>(list: T[], of: (one: T) => number): T | null =>
  list.reduce<T | null>((best, one) => (best === null || of(one) > of(best) ? one : best), null);

export const nameOf = ({ unit }: Field, id: string) => unit(id).name;
export const ours = ({ state }: Field) => state.units.filter(({ side, hp }) => side === 0 && hp > 0);
export const nameOfElement = ({ element }: Blow) => `${element[0]!.toUpperCase()}${element.slice(1)}`;
export const isSkill = ({ card }: Blow) => card !== 'attack' && card !== 'ultimate';

export const doing = ({ card, target }: Blow): BattleAction =>
  (card === 'attack' ? attack(target) : card === 'ultimate' ? { type: 'ultimate', target } : use(card, target));
export const askFor = (field: Field, { card, target, name }: Blow, refusal: string): Ask =>
  ({ task: `Use ${name} on ${nameOf(field, target)}`, does: card, to: [target], refusal });
// The strongest that keeps the bar full
export const plainest = (blows: Blow[]) => blows.find(({ card }) => card !== 'ultimate') ?? blows[0];
const isBlow = ({ card, target }: Blow, action: BattleAction) =>
  'target' in action && action.target === target && (action.type === 'skill' ? action.skillId : action.type) === card;
export const chosen = ({ before }: Told, action: BattleAction) => before.blows().find((blow) => isBlow(blow, action));

// Everything the move itself did to them
export const toll = (told: Told) => sum(told.state.units.filter(({ side }) => side === 1).map(({ id }) => told.dealt(id)));
// The move that was made on somebody better, or else the way
export function sameMove(told: Told, isFit: (blow: Blow) => boolean, way: BattleAction): BattleAction {
  const card = chosen(told, told.action)?.card;
  const other = told.before.blows().find((blow) => blow.card === card && isFit(blow));
  return other ? doing(other) : way;
}
// What another move would have done to them
export const tollOf = (told: Told, action: BattleAction) => toll(told.had({ action }));
export function sideBySide(told: Told, way: BattleAction): [string, number][] {
  const { name, target } = chosen(told, way)!;
  return [['What you did', toll(told)], [`${name} on ${nameOf(told, target)}`, tollOf(told, way)]];
}
