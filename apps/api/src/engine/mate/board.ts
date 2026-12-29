import type { BattleAction, BossView, ForecastView, Stance, ThreatView } from '@hollowtide/contracts';
import { BELL, FORGE, SPORES, TIDE, WIND, type BossRuleId } from '../../content/bosses.js';
import { rightAfter } from '../battle.js';
import { forecastFor } from '../forecast.js';
import { alive, foesOf, willAct } from '../rules.js';
import { threatsTo } from '../shelter.js';
import { sleeperView } from '../sleepers/index.js';
import type { BattleState, Unit } from '../types.js';

// How much each side of a fight counts for a stance
export interface Temper {
  // What hurts foes, what helps friends, and what answers an announced blow
  hurts: number; cares: number; answers: number;
  // What a full bar, and Resolve, have to be worth beyond the move itself
  bar: number; resolve: number;
  // Reads the rule of a great beast
  minds: boolean;
}
export const TEMPERS: Record<Stance, Temper> = {
  balanced: { hurts: 1, cares: 1, answers: 1, bar: 0.05, resolve: 0.04, minds: false },
  aggressive: { hurts: 1.35, cares: 0.7, answers: 0.4, bar: 0, resolve: 0, minds: false },
  defensive: { hurts: 0.85, cares: 1.35, answers: 1.4, bar: 0.1, resolve: 0.04, minds: false },
  boss: { hurts: 1, cares: 1.05, answers: 1.1, bar: 0.1, resolve: 0.06, minds: true },
};

const FALLEN = 0.5;
const costOf = (units: Unit[], threats: ThreatView[]) => threats.reduce((sum, { id, damage, falls }) => {
  const { hp, maxHp } = units.find((unit) => unit.id === id)!;
  return sum + Math.min(damage, hp) / maxHp + (falls ? FALLEN : 0);
}, 0);

// Everything on the table, read once for one decision
export interface Board {
  state: BattleState; unit: Unit; temper: Temper;
  forecast: ForecastView[]; threats: ThreatView[]; falling: number;
  // Shares of health a foe is about to take away
  blowOf: (foe: Unit) => number;
  // A Warden's big move, one round ahead, as a share of each one's health
  omen: ((unit: Unit) => number) | null;
  beast: BossView | null;
}
const OMEN_HITS: Record<BossRuleId, (unit: Unit) => number> = {
  tollingBell: () => BELL.damage, forgeCycle: () => FORGE.damage, turningWind: () => WIND.gust, heldTide: () => TIDE.damage,
  creepingSpores: ({ status }) => SPORES.damage + (status?.kind === 'poison' ? SPORES.poisoned : 0),
};
export function readBoard(real: BattleState, id: string, temper: Temper): Board {
  // Its own luck, never that of the battle
  const state = { ...real, rng: real.round * 7919 + real.turn };
  const unit = state.units.find((each) => each.id === id)!;
  const threats = threatsTo(state, unit.side);
  const blows = new Map(foesOf(state, unit).filter((foe) => foe.intent && willAct(state, foe)).map((foe) => [foe.id, costOf(state.units, threatsTo(state, unit.side, foe.id))]));
  return {
    state, unit, temper, threats, forecast: forecastFor(state, unit), falling: threats.filter(({ falls }) => falls).length,
    blowOf: ({ id: foe }) => blows.get(foe) ?? 0,
    omen: state.boss?.omen ? OMEN_HITS[state.boss.rule] : null, beast: sleeperView(state),
  };
}
const fallsTo = ({ omen }: Board, unit: Unit) => Boolean(omen) && unit.hp + unit.barrier <= unit.maxHp * omen!(unit);

// How many more stay up after this than without it
export function rescuedBy(board: Board, action: BattleAction): number {
  const { state, unit: { side }, falling } = board;
  const doomed = alive(state, side).filter((unit) => fallsTo(board, unit)).length;
  if (!falling && !doomed) return 0;
  const after = rightAfter(state, action);
  const left = threatsTo(after, side).filter(({ falls }) => falls).length;
  const omenLeft = after.boss?.omen ? alive(after, side).filter((unit) => fallsTo(board, unit)).length : 0;
  const lost = alive(state, side).length - alive(after, side).length;
  return falling - left + (doomed - omenLeft) - lost;
}
