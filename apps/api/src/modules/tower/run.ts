import { and, eq } from 'drizzle-orm';
import type { Db, Tx } from '../../db/client.js';
import { battles, towerRuns, type TowerRunRow } from '../../db/schema.js';
import { weekOf } from '../journal/calendar.js';

export interface CurrentRun extends TowerRunRow { inBattle: boolean }

export function thisSeason() {
  const { id, endsAt } = weekOf();
  return { id, endsAt };
}
export const isPast = (season: string) => season !== thisSeason().id;

// A new week ends a run, but never mid-battle
export async function currentRun(db: Db | Tx, playerId: string): Promise<CurrentRun | null> {
  const [run] = await db.select().from(towerRuns).where(and(eq(towerRuns.playerId, playerId), eq(towerRuns.status, 'active')));
  if (!run) return null;
  const [battle] = await db.select({ id: battles.id }).from(battles)
    .where(and(eq(battles.playerId, playerId), eq(battles.status, 'active'), eq(battles.towerRunId, run.id)));
  return battle || !isPast(run.season) ? { ...run, inBattle: Boolean(battle) } : null;
}

export async function updateRun(tx: Tx, id: string, values: Partial<TowerRunRow>) {
  await tx.update(towerRuns).set({ ...values, updatedAt: new Date() }).where(eq(towerRuns.id, id));
}

export async function isClimbing(db: Db | Tx, playerId: string, creatureId: string): Promise<boolean> {
  const run = await currentRun(db, playerId);
  return run?.team.some((member) => member.creatureId === creatureId) ?? false;
}
