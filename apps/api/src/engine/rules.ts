import type { Skill } from '../content/effects.js';
import { strengthenedSkill, trained } from '../content/ranks.js';
import { skillsFor, trainingOf, ultimateOf, type SkillDef } from '../content/skills.js';
import { RAINS, WEATHER_POWER, WEATHERS } from '../content/weather.js';
import type { ConditionId, Element, WeatherId } from '@hollowtide/contracts';
import type { BattleState, Condition, Side, Unit } from './types.js';

export const ULTIMATE_COST = 100;
export const DAMAGE_SCALE = 0.76;
export const WOUNDED_AT = 0.5;
export const PRESSURE = { from: 8, step: 0.12 };

// Before any training
export const plainSkill = (unit: Unit, id: string): SkillDef | undefined => skillsFor(unit).find((skill) => skill.id === id);
// An ability as this unit has it, at its own rank
export function skillDef(unit: Unit, id: string): SkillDef | undefined {
  const skill = plainSkill(unit, id);
  return skill && trained(skill, unit.skills.find((slot) => slot.id === id)?.rank ?? 1);
}
export const ultimateDef = (unit: Pick<Unit, 'kit' | 'perks'> & { skills: { rank: number }[] }): Skill => strengthenedSkill(ultimateOf(unit), trainingOf(unit.skills) * (1 + (unit.perks?.ultimate ?? 0)));
export const elementOf = (unit: Unit): Element => unit.elements[0]!;
export const alive = (state: BattleState, side: Side) => state.units.filter((u) => u.side === side && u.hp > 0);
export const unitOf = (state: BattleState, id: string | null | undefined) => state.units.find((u) => u.id === id);
export const standing = (state: BattleState, id: string) => state.units.some((u) => u.id === id && u.hp > 0);
export const foeOf = (side: Side) => (side === 0 ? 1 : 0) as Side;
export const foesOf = (state: BattleState, unit: Unit) => alive(state, foeOf(unit.side));
export const mates = (state: BattleState, unit: Unit) => alive(state, unit.side).filter((u) => u !== unit);
export const weakestOf = (units: Unit[]) => units.reduce<Unit | undefined>((low, unit) => (!low || unit.hp / unit.maxHp < low.hp / low.maxHp ? unit : low), undefined);
export const activeUnit = (state: BattleState) => unitOf(state, state.order[state.turn]) ?? null;
export const stampOf = ({ round, turn }: BattleState) => round * 100 + turn;
export const leadOf = ({ boss, sleeper }: BattleState): string | null => boss?.lead ?? sleeper?.lead ?? null;
export const leads = (state: BattleState, unit: Unit) => leadOf(state) === unit.id;
const BOSS_BAR = 1.3;
// Shares of a giant health bar would melt a Warden
export function barOf(state: BattleState, unit: Unit): number {
  if (!leads(state, unit)) return unit.maxHp;
  const foes = state.units.filter(({ side }) => side !== unit.side);
  return Math.min(unit.maxHp, (BOSS_BAR * foes.reduce((sum, { maxHp }) => sum + maxHp, 0)) / foes.length);
}

export const conditionOf = (unit: Unit, id: ConditionId): Condition | undefined => unit.conditions.find((condition) => condition.id === id);
export const amountOf = (unit: Unit, id: ConditionId) => conditionOf(unit, id)?.amount ?? 0;
export const stockOf = (unit: Unit, id: ConditionId) => conditionOf(unit, id)?.stock ?? 0;
export const speedOf = (unit: Unit) => unit.spd * (unit.status?.kind === 'chill' ? 0.7 : 1) * (1 + amountOf(unit, 'spdUp') - amountOf(unit, 'spdDown'));
export const lostSince = (unit: Unit, stamp: number) => unit.wounds.reduce((sum, [at, amount]) => (at > stamp ? sum + amount : sum), 0);

export const underWeather = ({ weather }: BattleState, id: WeatherId) => weather?.id === id;
export const weatherFactor = ({ weather }: BattleState, element: Element) => (weather && WEATHERS[weather.id].elements.includes(element) ? 1 + WEATHER_POWER : 1);
export const barrierFor = (state: BattleState, unit: Unit) => (unit.maxHp * 0.09 + unit.def * 0.18) * (underWeather(state, 'kilnHeat') ? RAINS.barrier : 1);
export const pressureOf = ({ round }: BattleState) => Math.max(0, round - PRESSURE.from + 1) * PRESSURE.step;

// Where a unit stands in this round
export const placeOf = ({ order }: BattleState, unit: Unit) => order.indexOf(unit.id);
export const hasActed = (state: BattleState, unit: Unit) => placeOf(state, unit) < state.turn;
export const willAct = (state: BattleState, unit: Unit) => placeOf(state, unit) > state.turn;
// Whoever has acted waits for the next round
export const lastToAct = (state: BattleState, units: Unit[]): Unit | undefined => {
  const wait = (unit: Unit) => placeOf(state, unit) + (willAct(state, unit) ? 0 : state.order.length);
  return units.reduce<Unit | undefined>((last, unit) => (!last || wait(unit) > wait(last) ? unit : last), undefined);
};
// Teammates with a turn left after this one, in order
export const matesToCome = (state: BattleState, unit: Unit) =>
  mates(state, unit).filter((mate) => placeOf(state, mate) > Math.max(state.turn, placeOf(state, unit))).sort((a, b) => placeOf(state, a) - placeOf(state, b));
export const nextMate = (state: BattleState, unit: Unit): Unit | undefined =>
  matesToCome(state, unit)[0] ?? mates(state, unit).sort((a, b) => speedOf(b) - speedOf(a))[0];
export const isFastest = (state: BattleState, unit: Unit) => state.units.every((u) => u.id === unit.id || u.hp <= 0 || speedOf(u) < speedOf(unit));
