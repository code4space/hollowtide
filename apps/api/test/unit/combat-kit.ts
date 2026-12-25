import type { SkillEffect } from '../../src/content/effects.js';
import type { KitId } from '../../src/content/roster.js';
import { ROSTER } from '../../src/content/roster.js';
import { skillsFor, ultimateOf } from '../../src/content/skills.js';
import { speciesNamed, type Species } from '../../src/content/species.js';
import type { BattleAction, BattleEvent, CommandId, WeatherId } from '@hollowtide/contracts';
import type { BossRuleId } from '../../src/content/bosses.js';
import { applyAction, createBattle, type HeadStart } from '../../src/engine/battle.js';
import { activeUnit } from '../../src/engine/rules.js';
import { unitSetup } from '../../src/engine/setup.js';
import type { BattleState, Grade, Unit, UnitSetup } from '../../src/engine/types.js';

export const STURDY = { hp: 4000, atk: 60, def: 100, spd: 100 };
export const firstOf = (kit: KitId): Species => ROSTER.find((species) => species.kit === kit)!;
export const lastOf = (kit: KitId): Species => ROSTER.findLast((species) => species.kit === kit)!;

type Over = Partial<UnitSetup> & { spd?: number };
// Plenty of health, so nobody falls by accident
export function fighter(species: Species | string, { spd = 100, ...over }: Over = {}): UnitSetup {
  const own = typeof species === 'string' ? speciesNamed(species) : species;
  return { ...unitSetup(own, 20, { ...STURDY, spd }, 1), ...over };
}
// No element helps or hurts, no trait gets in the way
export const dummy = (spd = 1, over: Partial<UnitSetup> = {}): UnitSetup => fighter('Slagmaw', { spd, elements: ['gale'], role: 'Combat', name: 'Dummy', ...over });

interface Terms { seed?: number; ai?: Grade | null; weather?: WeatherId; boss?: BossRuleId; fresh?: boolean; commands?: [CommandId[] | null, CommandId[] | null]; ahead?: HeadStart; roundLimit?: number }
// Past the first turn, where everybody is Anchored, unless told otherwise
export function begin(mine: UnitSetup[], theirs: UnitSetup[], { seed = 11, ai = null, fresh = false, ...terms }: Terms = {}) {
  const start = createBattle({ seed, teams: [mine, theirs], ai: [null, ai], ...terms });
  if (!fresh) for (const each of start.state.units) each.anchored = false;
  return start;
}
export const battle = (mine: UnitSetup[], theirs: UnitSetup[], terms?: Terms): BattleState => begin(mine, theirs, terms).state;

export const unit = (state: BattleState, id: string): Unit => state.units.find((each) => each.id === id)!;
export const act = (state: BattleState, action: BattleAction) => applyAction(state, activeUnit(state)!.side, action);
export const defend: BattleAction = { type: 'defend' };
export const attack = (target = 'b0'): BattleAction => ({ type: 'attack', target });
export const cast = (skillId: string, target = 'b0'): BattleAction => ({ type: 'skill', skillId, target });
export const unleash = (target = 'b0'): BattleAction => ({ type: 'ultimate', target });
export const say = (commandId: CommandId, target?: string): BattleAction => ({ type: 'command', commandId, target });
export const slotOf = (species: Species, slot: 0 | 1 | 2) => skillsFor(species)[slot];
// The number a test needs, read from the ability itself
type EffectOf<K extends SkillEffect['kind']> = Extract<SkillEffect, { kind: K }>;
export function effectOf<K extends SkillEffect['kind']>(kit: KitId, slot: 0 | 1 | 2, kind: K): EffectOf<K> {
  return skillsFor(lastOf(kit))[slot].effects.find((effect): effect is EffectOf<K> => effect.kind === kind)!;
}

export function ultimateEffect<K extends SkillEffect['kind']>(kit: KitId, kind: K): EffectOf<K> {
  return ultimateOf({ kit }).effects.find((effect): effect is EffectOf<K> => effect.kind === kind)!;
}

// Everybody else defends until this unit is up
export function until(state: BattleState, id: string): { state: BattleState; events: BattleEvent[] } {
  const events: BattleEvent[] = [];
  let now = state;
  while (now.winner === null && activeUnit(now)!.id !== id) {
    const step = act(now, defend);
    now = step.state;
    events.push(...step.events);
  }
  return { state: now, events };
}
export function passRound(state: BattleState): { state: BattleState; events: BattleEvent[] } {
  const events: BattleEvent[] = [];
  let now = state;
  while (now.winner === null && now.round === state.round) {
    const step = act(now, defend);
    now = step.state;
    events.push(...step.events);
  }
  return { state: now, events };
}

type EventOf<T extends BattleEvent['t']> = Extract<BattleEvent, { t: T }>;
export const only = <T extends BattleEvent['t']>(events: BattleEvent[], t: T): EventOf<T>[] => events.filter((event): event is EventOf<T> => event.t === t);
export const hitsOn = (events: BattleEvent[], id: string) => only(events, 'damage').filter((event) => event.unit === id);
export const conditions = (of: Unit) => of.conditions.map(({ id }) => id).sort();
export const condition = (id: Unit['conditions'][number]['id'], amount: number, turns = 2, by = 'a0'): Unit['conditions'][number] => ({ id, amount, turns, since: 0, by });
export const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
