import { expect } from 'vitest';
import type { BattleEvent } from '@hollowtide/contracts';
import { RESOLVE } from '../../src/content/captain.js';
import { CONDITIONS, FUSE_GROWS } from '../../src/content/conditions.js';
import type { SkillEffect } from '../../src/content/effects.js';
import type { KitId } from '../../src/content/roster.js';
import { SUMMONS } from '../../src/content/summons.js';
import { SIDE_HIT } from '../../src/engine/damage.js';
import type { BattleState, Grade, UnitSetup } from '../../src/engine/types.js';
import { battle, condition, dummy, fighter, lastOf, unit } from './combat-kit.js';

const percent = (value: number) => Math.round(value * 100);
export interface Numbers { told: number[]; allowed: number[] }
const exactly = (...values: number[]): Numbers => ({ told: values.map(percent), allowed: values.map(percent) });
const joined = (inner: Numbers[]): Numbers => ({ told: inner.flatMap(({ told }) => told), allowed: inner.flatMap(({ allowed }) => allowed) });
const within = (effects: SkillEffect[]): Numbers => joined(effects.map(numbersIn));
// Told are the numbers a player must be able to read
export function numbersIn(effect: SkillEffect): Numbers {
  switch (effect.kind) {
    case 'hit': {
      const told = [effect.power, effect.bonus?.by, effect.perFoe?.by, effect.perHeld, effect.perStack?.by, effect.drain, effect.splash, effect.ignoreDefence, effect.ignoresIfDrawn].flatMap((value) => (value ? [percent(value)] : []));
      return { told, allowed: [...told, ...(effect.critBonus ? [percent(effect.critBonus)] : [])] };
    }
    case 'condition': {
      const amount = percent(effect.amount ?? CONDITIONS[effect.id].amount);
      const grows = effect.id === 'fuse' ? [percent(FUSE_GROWS)] : [];
      return { told: [...(effect.amount && amount !== 100 ? [amount] : []), ...grows], allowed: [amount, ...grows] };
    }
    case 'heal': case 'restore': case 'recoil': {
      const told = [effect.share, 'perFoe' in effect ? effect.perFoe?.by : 0, 'perHeld' in effect ? effect.perHeld : 0, 'perStack' in effect ? effect.perStack?.by : 0].flatMap((value) => (value ? [percent(value)] : []));
      return { told, allowed: told };
    }
    case 'status': return { told: effect.chance < 1 ? [percent(effect.chance)] : [], allowed: [percent(effect.chance)] };
    case 'assist': return exactly(effect.power, effect.ifMarked);
    case 'douse': case 'muster': case 'storm': case 'volley': return exactly(effect.power);
    case 'barrier': return exactly(...[effect.perFoe, effect.perStack].flatMap((per) => (per ? [per.by] : [])));
    case 'ready': return { told: effect.power && effect.power !== 1 ? [percent(effect.power)] : [], allowed: [percent(effect.power ?? 0), ...(effect.hits ? [percent(SIDE_HIT)] : [])] };
    case 'tie': case 'encore': case 'crush': case 'repay': return exactly(effect.share);
    case 'give': return exactly(...(effect.share < 1 ? [effect.share] : []));
    case 'glass': return exactly(effect.share, effect.scale);
    case 'roll': return exactly(effect.by, effect.upTo);
    case 'later': return within(effect.effects);
    case 'snuff': return within(effect.gives);
    case 'mishap': return within(effect.ways);
    case 'revive': return joined([exactly(effect.share), within(effect.otherwise)]);
    // Its own card says what it does
    case 'summon': return { told: [], allowed: within(SUMMONS[effect.id].effects).allowed };
    default: return { told: [], allowed: [] };
  }
}

// Half may stand in words
export function checkWords(description: string, effects: SkillEffect[]) {
  const written = [...description.matchAll(/(\d+)%/g)].map(([, value]) => Number(value));
  const { allowed } = within(effects);
  // A condition of the usual strength may go by its name
  const named = (effect: SkillEffect) => effect.kind === 'condition' && effect.amount === CONDITIONS[effect.id].amount && description.includes(CONDITIONS[effect.id].name);
  const { told } = within(effects.filter((effect) => !named(effect)));
  for (const value of written) expect(allowed).toContain(value);
  for (const value of told) expect(/\bhalf\b/.test(description) ? [...written, 50] : written, `${value}% is not told`).toContain(value);
  for (const effect of effects) if (effect.kind === 'momentum' || effect.kind === 'sap') expect(description).toMatch(new RegExp(`\\b${effect.amount}( Momentum)?\\b`));
}

// Everything that could matter is on the field
export function busyField(kit: KitId, seed: number, side: 0 | 1 = 0, ai: Grade | null = null, over: Partial<UnitSetup> = {}): BattleState {
  const strong = (spd: number) => ({ stats: { hp: 1500, atk: 300, def: 250, spd } });
  const team = [fighter(lastOf(kit), { ...strong(900), ...over }), dummy(0, { ...strong(800), role: 'Support' }), dummy(0, { ...strong(700), role: 'Tanker' })];
  const foes = [dummy(0, strong(3)), dummy(0, strong(2)), dummy(0, strong(1))];
  const state = battle(side === 0 ? team : foes, side === 0 ? foes : team, { seed, ai });
  const [mine, theirs] = side === 0 ? ['a', 'b'] : ['b', 'a'];
  // Even whoever starts late is up here
  state.order = [`${mine}0`, ...state.order.filter((id) => id !== `${mine}0`)];
  for (const each of state.units) each.hp = 1000;
  Object.assign(unit(state, `${mine}1`), { status: { kind: 'poison', turns: 3 }, conditions: [condition('defDown', 0.3)], wounds: [[101, 900]], guard: 1 });
  Object.assign(unit(state, `${theirs}0`), { status: { kind: 'burn', turns: 3 }, conditions: [condition('atkUp', 0.3)], barrier: 300, barrierRound: 9 });
  unit(state, `${theirs}1`).status = { kind: 'poison', turns: 3 };
  state.momentum = [40, 40];
  return state;
}

const QUIET: BattleEvent['t'][] = ['move', 'momentum', 'turn', 'round', 'tick', 'skip', 'recover'];
export const visible = (events: BattleEvent[]) => events.filter(({ t }) => !QUIET.includes(t));

const numbersOf = (event: BattleEvent) => Object.values(event).filter((value): value is number => typeof value === 'number');
// True after any step of any battle
export function checkSound(state: BattleState, events: BattleEvent[]) {
  for (const event of events) for (const value of numbersOf(event)) expect(Number.isInteger(value) && value >= 0, JSON.stringify(event)).toBe(true);
  for (const { resolve } of (state.captains ?? []).flatMap((captain) => captain ?? [])) expect(Number.isInteger(resolve) && resolve >= 0 && resolve <= RESOLVE.most).toBe(true);
  for (const { by, rounds } of state.summons ?? []) expect(rounds > 0 && state.units.some(({ id, hp }) => id === by && hp > 0)).toBe(true);
  for (const value of state.momentum) expect(Number.isInteger(value) && value >= 0 && value <= 100).toBe(true);
  for (const each of state.units) {
    for (const value of [each.atk, each.def, each.spd]) expect(Number.isFinite(value) && value >= 0, `${each.name} ${JSON.stringify(each)}`).toBe(true);
    for (const value of [each.hp, each.barrier, each.guard]) expect(Number.isInteger(value) && value >= 0, `${each.name} ${JSON.stringify(each)}`).toBe(true);
    expect(each.hp).toBeLessThanOrEqual(each.maxHp);
    expect(each.guard).toBeLessThanOrEqual(each.maxGuard);
    if (each.fainted) expect([each.hp, each.conditions, each.late ?? []]).toEqual([0, [], []]);
    for (const { id, turns, stock = 0, tied } of each.conditions) {
      expect(CONDITIONS[id].lasts ? turns === 0 : turns > 0, `${each.name} ${id} ${turns}`).toBe(true);
      expect(Number.isInteger(stock) && stock >= 0).toBe(true);
      if (tied) expect(state.units.find((other) => other.id === tied)!.conditions.some((other) => other.id === id && other.tied === each.id)).toBe(true);
    }
  }
}
