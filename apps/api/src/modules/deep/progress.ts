import { and, eq } from 'drizzle-orm';
import type { Balances, Depth, FlagView, SleeperId } from '@hollowtide/contracts';
import { getSleeper, SLEEPERS, TWISTS, type TwistDef } from '../../content/sleepers.js';
import type { NoteDef } from '../../content/sleepers/types.js';
import type { Db, Tx } from '../../db/client.js';
import { sleeperProgress, type SleeperProgressRow } from '../../db/schema.js';
import { weekOf, type Period } from '../journal/calendar.js';

export type Progress = Omit<SleeperProgressRow, 'playerId'>;
export const FLAG_FROM = 2, GILDED_FROM = 3;
export const NOBODY_YET = (sleeperId: SleeperId): Progress => ({ sleeperId, depth: 0, tries: 0, wins: 0, seen: [], feats: [], best: {} });

export async function progressOf(db: Db | Tx, playerId: string): Promise<(id: SleeperId) => Progress> {
  const rows = await db.select().from(sleeperProgress).where(eq(sleeperProgress.playerId, playerId));
  return (id) => rows.find(({ sleeperId }) => sleeperId === id) ?? NOBODY_YET(id);
}
export async function saveProgress(tx: Tx, playerId: string, { sleeperId, ...values }: Progress) {
  await tx.insert(sleeperProgress).values({ playerId, sleeperId, ...values })
    .onConflictDoUpdate({ target: [sleeperProgress.playerId, sleeperProgress.sleeperId], set: values });
}
export const findProgress = async (tx: Tx, playerId: string, id: SleeperId): Promise<Progress> =>
  (await tx.select().from(sleeperProgress).where(and(eq(sleeperProgress.playerId, playerId), eq(sleeperProgress.sleeperId, id))))[0] ?? NOBODY_YET(id);

export const isLearned = ({ tries, done }: NoteDef, progress: Progress) =>
  (tries !== undefined && progress.tries >= tries) || (done !== undefined && progress.seen.includes(done));
export const flagOf = ({ sleeperId, depth }: Progress): FlagView | null =>
  (depth >= FLAG_FROM ? { id: sleeperId, name: getSleeper(sleeperId).flag, gilded: depth >= GILDED_FROM } : null);
export const flagNamed = (flag: { id: SleeperId; gilded: boolean } | null): FlagView | null => flag && { ...flag, name: getSleeper(flag.id).flag };

export const RESTLESS_REWARD: Partial<Balances> = { draw: 5, pearl: 1, amber: 1, log: 1, shard: 15, dust: 60 };
export const RESTLESS_KEY = 'restless';
export interface Restless { id: SleeperId; depth: Depth; twist: TwistDef; week: Period }
// Only those put to sleep before can turn over
export function restlessOf(of: (id: SleeperId) => Progress, week = weekOf()): Restless | null {
  const beaten = SLEEPERS.filter(({ id }) => of(id).depth > 0);
  if (!beaten.length) return null;
  const place = week.index % beaten.length;
  const { id } = beaten[place]!;
  // One further each time around, or each would keep its own
  const twist = TWISTS[(place + Math.floor(week.index / beaten.length)) % TWISTS.length]!;
  return { id, depth: of(id).depth as Depth, twist, week };
}
