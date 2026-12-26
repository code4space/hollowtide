import type { Element, Role } from '@hollowtide/contracts';
import type { BattleState, Unit } from '../../engine/types.js';

const team = ({ units }: BattleState) => units.filter(({ side }) => side === 0);
const all = (rule: (unit: Unit) => boolean) => (end: BattleState) => team(end).length === 3 && team(end).every(rule);
const count = ({ sleeper }: BattleState, what: string) => sleeper?.done[what] ?? 0;

// Rules a team can set itself
export const neverFell = (end: BattleState) => team(end).every(({ id, fainted }) => !fainted && !end.feats?.units?.[id]?.falls);
export const tiersUpTo = (tier: number) => all((unit) => unit.tier <= tier);
export const rolesOnly = (role: Role) => all((unit) => unit.role === role);
export const without = (role: Role) => (end: BattleState) => team(end).every((unit) => unit.role !== role);
export const sharing = (element: Element) => all(({ elements }) => elements.includes(element));
export const within = (rounds: number) => ({ round }: BattleState) => round <= rounds;
export const times = (what: string, least: number) => (end: BattleState) => count(end, what) >= least;
export const never = (what: string) => (end: BattleState) => count(end, what) === 0;
export const neverLanded = (move: string) => never(`landed:${move}`);
