import { REST_AFTER_FLOOR, type FloorKind } from '../../content/tower.js';
import type { ExpeditionMember } from '../../db/schema.js';
import type { BattleState } from '../../engine/types.js';
import { afterBattle, rested } from '../journey/team.js';
import { totalOf } from './boons.js';

export function afterFloor(team: ExpeditionMember[], state: BattleState, kind: FloorKind, boons: string[]): ExpeditionMember[] {
  if (kind === 'boss') return team.map(({ creatureId }) => rested(creatureId));
  const rest = REST_AFTER_FLOOR + totalOf(boons, 'team').rest / 100;
  return team.map((member) => afterBattle(member, state))
    .map((member) => (member.health > 0 ? { ...member, health: Math.min(1, member.health + rest) } : member));
}
