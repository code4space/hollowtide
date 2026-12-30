import type { BattleAction, CommandId, ConditionId, ShelterView, ThreatView } from '@hollowtide/contracts';
import { COMMANDS } from '../content/captain.js';
import { rightAfter } from './battle.js';
import { blockedBy, captainOf } from './captain.js';
import { intentView } from './intents.js';
import { alive, foeOf } from './rules.js';
import { isOut } from './traits.js';
import type { BattleState, Side, Unit } from './types.js';

// What all announced blows together would do to each of one side, or those of a single foe
export function threatsTo(state: BattleState, side: Side, by?: string): ThreatView[] {
  const awake = alive(state, foeOf(side)).filter((foe) => !isOut(foe) && (!by || by === foe.id));
  const hits = awake.flatMap((foe) => intentView(state, foe)?.hits ?? []);
  return alive(state, side).filter(({ id }) => hits.some((hit) => hit.id === id)).map(({ id, hp, barrier, anchored }) => {
    const total = hits.reduce((sum, hit) => sum + (hit.id === id ? hit.damage : 0), 0);
    const damage = Math.max(0, total - barrier);
    return { id, damage, falls: damage >= hp && !anchored };
  });
}

const COVERS: ConditionId[] = ['braced', 'guarded'];
const covers = (id: CommandId) => COMMANDS[id].effects.some((effect) => effect.kind === 'barrier' || (effect.kind === 'condition' && COVERS.includes(effect.id)));
function movesOf(state: BattleState, { id: target, side }: Unit): [string, BattleAction][] {
  const words = (captainOf(state, side)?.commands ?? []).filter(({ id }) => covers(id) && !blockedBy(state, side, id));
  return [['defend', { type: 'defend' }], ...words.map(({ id }): [string, BattleAction] => [id, { type: 'command', commandId: id, target }])];
}
// The same threats, once whoever acts has guarded or called for cover
export function shelterFor(state: BattleState, unit: Unit): ShelterView[] {
  const now = new Map(threatsTo(state, unit.side).map(({ id, damage }) => [id, damage]));
  if (!now.size) return [];
  return movesOf(state, unit).flatMap(([action, move]) => {
    const threats = threatsTo(rightAfter(state, move), unit.side).filter(({ id, damage }) => damage < (now.get(id) ?? 0));
    return threats.length ? [{ action, threats }] : [];
  });
}
