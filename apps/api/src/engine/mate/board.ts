import type { BattleAction, BossView, ForecastView, Stance, ThreatView } from '@hollowtide/contracts';
import type { SkillEffect } from '../../content/effects.js';
import { BELL, FORGE, SPORES, TIDE, WIND, type BossRuleId } from '../../content/bosses.js';
import { rightAfter } from '../battle.js';
import { blowOf, chipOf, strikesOf } from '../damage.js';
import { forecastFor } from '../forecast.js';
import { alive, elementOf, foesOf, skillDef, ultimateDef, willAct } from '../rules.js';
import { threatsTo } from '../shelter.js';
import { sleeperView } from '../sleepers/index.js';
import { PLAIN_ATTACK } from '../traits.js';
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
  balanced: { hurts: 1.1, cares: 1.05, answers: 1, bar: 0, resolve: 0.05, minds: false },
  aggressive: { hurts: 1.25, cares: 0.85, answers: 0.7, bar: 0, resolve: 0, minds: false },
  defensive: { hurts: 0.85, cares: 1.35, answers: 1.4, bar: 0.1, resolve: 0.1, minds: false },
  boss: { hurts: 1, cares: 1.15, answers: 1.2, bar: 0.1, resolve: 0.1, minds: true },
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
export const effectsOf = (unit: Unit, action: BattleAction): SkillEffect[] =>
  (action.type === 'skill' ? skillDef(unit, action.skillId)!.effects : action.type === 'ultimate' ? ultimateDef(unit).effects : action.type === 'attack' ? PLAIN_ATTACK : []);
// Guard that a move would take off this foe
export function chipsOf({ state, unit }: Board, action: BattleAction, foe: Unit): number {
  const hit = effectsOf(unit, action).find((effect) => effect.kind === 'hit');
  if (!hit || foe.broken) return 0;
  const element = (action.type === 'skill' && skillDef(unit, action.skillId)!.element) || (action.type === 'ultimate' && ultimateDef(unit).element) || elementOf(unit);
  return chipOf(state, unit, foe, blowOf(hit, element, hit.power, action.type !== 'attack')) * strikesOf(unit, foe, hit).length;
}
const fallsTo = ({ omen }: Board, unit: Unit) => Boolean(omen) && unit.hp + unit.barrier <= unit.maxHp * omen!(unit);

// Shares of health that barriers would keep from the big move. A gust blows them away
const keptFrom = ({ omen }: Board, state: BattleState, side: Unit['side']) =>
  (!omen || state.boss?.rule === 'turningWind' ? 0 : alive(state, side).reduce((sum, unit) => sum + Math.min(unit.barrier / unit.maxHp, omen(unit)), 0));

export interface Shelter { rescued: number; kept: number }
const NONE: Shelter = { rescued: 0, kept: 0 };
// How many more stay up after this than without it, and what it keeps from the big move
export function shelterOf(board: Board, action: BattleAction): Shelter {
  const { state, unit: { side }, falling, omen } = board;
  if (!falling && !omen) return NONE;
  const after = rightAfter(state, action);
  const down = (now: BattleState) => (now.boss?.omen ? alive(now, side).filter((unit) => fallsTo(board, unit)).length : 0);
  const left = threatsTo(after, side).filter(({ falls }) => falls).length;
  const lost = alive(state, side).length - alive(after, side).length;
  return { rescued: falling - left + (down(state) - down(after)) - lost, kept: Math.max(0, keptFrom(board, after, side) - keptFrom(board, state, side)) };
}
