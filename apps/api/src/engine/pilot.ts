import type { BattleAction, CommandId, ForecastView, Stance } from '@hollowtide/contracts';
import { RESOLVE } from '../content/captain.js';
import { CONDITIONS } from '../content/conditions.js';
import type { SkillEffect } from '../content/effects.js';
import type { Reason } from '../content/mate.js';
import { optionsFor, wordsFor, type Option, type Word } from './ai.js';
import { captainOf } from './captain.js';
import { effectsOf, readBoard, shelterOf, TEMPERS, type Board } from './mate/board.js';
import { signsFor, type Sign } from './mate/signs.js';
import { alive, foesOf, unitOf } from './rules.js';
import type { BattleState, PlainAction, Unit } from './types.js';

export interface Decision { action: BattleAction; reason: Reason; about: Unit | null }

const NEEDS_CARE = 0.8;
const isHurt = (unit: Unit) => unit.hp < unit.maxHp * NEEDS_CARE;
// In shares of a health bar
const PER_RESCUE = 0.45, PER_BLOW = 0.4, PER_KEPT = 0.5;
const SHELTERS: CommandId[] = ['brace', 'mend', 'notYet', 'toll'];
const highest = <T extends { worth: number }>(each: T[]): T | null => each.reduce<T | null>((top, one) => (!top || one.worth > top.worth ? one : top), null);

function wordNow(board: Board): Decision | null {
  const { state, unit, temper } = board;
  const isFull = (captainOf(state, unit.side)?.resolve ?? 0) >= RESOLVE.most;
  const worthOf = ({ id, target, worth, price }: Word) => {
    const shelters = SHELTERS.includes(id);
    const rescued = shelters ? Math.max(0, shelterOf(board, { type: 'command', commandId: id, target }).rescued) : 0;
    return worth * (shelters ? temper.cares : temper.hurts) + rescued * PER_RESCUE * temper.answers - price - (isFull || rescued ? 0 : temper.resolve);
  };
  const best = highest(wordsFor(state, unit).map((word) => ({ word, worth: worthOf(word) })));
  if (!best || best.worth <= 0) return null;
  const { id, target } = best.word;
  const about = unitOf(state, target) ?? null;
  const onlyCures = id === 'mend' && about?.status && !isHurt(about);
  return { action: { type: 'command', commandId: id, target }, reason: onlyCures ? 'cures' : id, about };
}

interface Move { action: PlainAction; effects: SkillEffect[]; target: Unit | null; isBlow: boolean; rows: ForecastView[]; rescued: number; sign: Sign | null; worth: number }

const sweeps = (effects: SkillEffect[]) => effects.some((effect) => effect.kind === 'hit' && effect.to === 'foes');

function weigh(board: Board, { action, score }: Option): Move {
  const { state, unit, temper } = board;
  const effects = effectsOf(unit, action);
  const target = ('target' in action && unitOf(state, action.target)) || null;
  const isBlow = sweeps(effects) || (target !== null && target.side !== unit.side);
  const id = action.type === 'skill' ? action.skillId : action.type;
  const rows = isBlow ? board.forecast.filter((row) => row.action === id && (sweeps(effects) || row.target === target?.id)) : [];
  // A foe that falls or breaks does not strike
  const spared = rows.filter(({ fells, breaks }) => fells || breaks).reduce((sum, row) => sum + board.blowOf(unitOf(state, row.target)!), 0);
  const { rescued, kept } = isBlow ? { rescued: 0, kept: 0 } : shelterOf(board, action);
  const sign = temper.minds ? signsFor(board, action) : null;
  const worth = score * (isBlow ? temper.hurts : temper.cares) + (spared * PER_BLOW + rescued * PER_RESCUE + kept * PER_KEPT) * temper.answers + (sign?.weight ?? 0) - (action.type === 'ultimate' ? temper.bar : 0);
  return { action, effects, target, isBlow, rows, rescued, sign, worth };
}

// Of all it hits, the foe worth a word
const tellingOf = (rows: ForecastView[]) => rows.find(({ fells }) => fells) ?? rows.find(({ breaks }) => breaks) ?? rows[0];
// The strongest reason a player would give for it
function reasonFor(board: Board, { action, effects, target, isBlow, rows, rescued, sign }: Move): Reason {
  const { state, unit, threats } = board;
  const has = (...kinds: SkillEffect['kind'][]) => effects.some(({ kind }) => kinds.includes(kind));
  const row = tellingOf(rows);
  if (rows.filter(({ fells }) => fells).length >= foesOf(state, unit).length) return 'ends';
  if (rescued > 0) return target && target !== unit ? 'rescues' : action.type === 'defend' ? 'guards' : 'covers';
  if (sign && sign.weight >= 0 && !(row?.fells && sign.reason !== 'window')) return sign.reason;
  if (action.type === 'ultimate') return isBlow ? 'unleashes' : 'rallies';
  if (row?.fells) return 'fells';
  if (row?.breaks) return board.omen ? 'stops' : 'breaks';
  if (action.type === 'defend') return threats.some(({ id }) => id === unit.id) ? 'guards' : 'waits';
  if (!isBlow) {
    if (has('taunt', 'cover')) return 'draws';
    if (has('heal', 'restore', 'tie') && alive(state, unit.side).some(isHurt)) return 'mends';
    if (has('cure', 'pass') && alive(state, unit.side).some(({ status }) => status)) return 'cures';
    if (has('barrier', 'give', 'glass')) return 'covers';
    if (has('ready', 'roll', 'hide')) return target && target !== unit ? 'lifts' : 'readies';
    if (effects.some((effect) => effect.kind === 'condition' && !CONDITIONS[effect.id].good)) return 'softens';
    return target && target !== unit ? 'lifts' : 'gathers';
  }
  if (row?.reaction) return 'reacts';
  if (row?.effect === 'weak') return 'weakness';
  if (sweeps(effects)) return 'sweeps';
  return has('status', 'condition', 'spread') ? 'plants' : 'strikes';
}
// Whom the words are about
function aboutOf({ state, unit }: Board, { target, rows, sign }: Move, reason: Reason): Unit | null {
  if (sign && reason === sign.reason && sign.about) return sign.about;
  const team = alive(state, unit.side);
  if (reason === 'mends' && target === unit) return team.reduce((low, mate) => (mate.hp / mate.maxHp < low.hp / low.maxHp ? mate : low));
  if (reason === 'cures' && !target?.status) return team.find(({ status }) => status) ?? target;
  return unitOf(state, tellingOf(rows)?.target) ?? target ?? unit;
}

export function decide(state: BattleState, { id }: Unit, stance: Stance): Decision {
  const board = readBoard(state, id, TEMPERS[stance]);
  const word = wordNow(board);
  if (word) return word;
  const move = highest(optionsFor(board.state, board.unit, 'elite').map((option) => weigh(board, option)))!;
  const reason = reasonFor(board, move);
  return { action: move.action, reason, about: aboutOf(board, move, reason) };
}
// What the first mate would do now, from what the player can see. A command comes before the move and never ends the turn
export type Pilot = (state: BattleState, unit: Unit, stance: Stance) => BattleAction;
export const pilot: Pilot = (state, unit, stance) => decide(state, unit, stance).action;
