import { and, eq, isNull } from 'drizzle-orm';
import type { Db, Tx } from '../../db/client.js';
import { creatures, type CreatureRow } from '../../db/schema.js';
import { expToNext, levelCap } from '../../engine/stats.js';
import type { Away } from '../mill/away.js';

// Learning without a fight: at the mill, and over a book
export type Learner = Pick<CreatureRow, 'level' | 'exp' | 'star'>;
export interface Lesson { level: number; exp: number; gained: number; capped: boolean }

// What is left until nobody could teach it more
export function roomFor({ level, exp, star }: Learner, ceiling: number): number {
  const top = Math.min(ceiling, levelCap(star));
  let room = -exp;
  for (let at = level; at < top; at++) room += expToNext(at);
  return Math.max(0, room);
}
export function learnUpTo(learner: Learner, ceiling: number, offered: number): Lesson {
  const room = roomFor(learner, ceiling);
  const gained = Math.min(room, Math.round(offered));
  let { level } = learner;
  let pool = learner.exp + gained;
  if (gained) while (pool >= expToNext(level)) pool -= expToNext(level++);
  return { level, exp: pool, gained, capped: offered > room };
}

type Known = Pick<CreatureRow, 'id' | 'speciesId' | 'level'>;
// The strongest who is not away, and never the learner itself
export const teacherOf = <Row extends Known>(rows: Row[], away: Away, learner?: string): Row | null =>
  rows.filter(({ id }) => id !== learner && !away.has(id)).reduce<Row | null>((best, row) => (!best || row.level > best.level ? row : best), null);
export const crewOf = (db: Db | Tx, playerId: string) => db.select().from(creatures).where(and(eq(creatures.playerId, playerId), isNull(creatures.exiledAt)));
