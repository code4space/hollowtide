import { and, eq, sql } from 'drizzle-orm';
import { NO_MARKS, type FamilyMarks } from '../../content/mastery.js';
import type { Db, Tx } from '../../db/client.js';
import { families } from '../../db/schema.js';
import { rejected } from '../../http/errors.js';

export type Marks = (family: number) => FamilyMarks;
export async function loadMarks(db: Db | Tx, playerId: string): Promise<Marks> {
  const rows = await db.select().from(families).where(eq(families.playerId, playerId));
  const known = new Map(rows.map(({ family, echoes, earned }) => [family, { echoes, earned }]));
  return (family) => known.get(family) ?? NO_MARKS;
}

export async function gainEchoes(tx: Tx, playerId: string, family: number, gained: number): Promise<FamilyMarks> {
  const [row] = await tx.insert(families).values({ playerId, family, echoes: gained, earned: gained })
    .onConflictDoUpdate({ target: [families.playerId, families.family], set: { echoes: sql`${families.echoes} + ${gained}`, earned: sql`${families.earned} + ${gained}` } }).returning();
  return { echoes: row!.echoes, earned: row!.earned };
}
export async function spendEchoes(tx: Tx, playerId: string, family: number, cost: number) {
  if (!cost) return;
  const spent = await tx.update(families).set({ echoes: sql`${families.echoes} - ${cost}` })
    .where(and(eq(families.playerId, playerId), eq(families.family, family), sql`${families.echoes} >= ${cost}`)).returning();
  if (!spent.length) throw rejected('not_enough', `You need ${cost} echoes of its family`);
}
