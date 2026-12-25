import { and, inArray, isNull } from 'drizzle-orm';
import { itemsOf, without } from '../../content/skills.js';
import type { Db, Tx } from '../../db/client.js';
import { creatures, type CreatureRow, type ExpeditionMember } from '../../db/schema.js';
import type { BattleState } from '../../engine/types.js';

export interface Companion { member: ExpeditionMember; row: CreatureRow }

export const rested = (creatureId: string): ExpeditionMember => ({ creatureId, health: 1, usedItems: [] });

export function afterBattle(member: ExpeditionMember, state: BattleState): ExpeditionMember {
  const unit = state.units.find(({ creatureId }) => creatureId === member.creatureId);
  if (!unit) return member;
  return { ...member, health: unit.hp / unit.maxHp, usedItems: without(itemsOf(unit), unit.items) };
}

// Wagers can exile a member mid-journey
export async function companions(db: Db | Tx, team: ExpeditionMember[]): Promise<Companion[]> {
  const rows = await db.select().from(creatures).where(and(inArray(creatures.id, team.map(({ creatureId }) => creatureId)), isNull(creatures.exiledAt)));
  return team.flatMap((member) => {
    const row = rows.find(({ id }) => id === member.creatureId);
    return row ? [{ member, row }] : [];
  });
}
