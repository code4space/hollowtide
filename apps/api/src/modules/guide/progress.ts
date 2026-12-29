import { eq, sql } from 'drizzle-orm';
import type { Feature, JourneyView } from '@hollowtide/contracts';
import type { Facts } from '../../content/goals.js';
import { FEATURE_NAMES, JOURNEY, lockText, openAt, openWith } from '../../content/journey.js';
import type { Db, Tx } from '../../db/client.js';
import { players } from '../../db/schema.js';
import { AppError, unauthorized } from '../../http/errors.js';
import { loadSnapshot } from '../journal/snapshot.js';

export function stepFrom(stored: number, facts: Facts): number {
  let at = stored;
  while (at < JOURNEY.length && JOURNEY[at]!.measure(facts) >= JOURNEY[at]!.target) at += 1;
  return at;
}

const storedStep = async (db: Db | Tx, playerId: string): Promise<number> => {
  const [player] = await db.select({ step: players.journeyStep }).from(players).where(eq(players.id, playerId));
  if (!player) throw unauthorized();
  return player.step;
};
// Written down once reached, never lowered by a slower request
export async function advance(db: Db | Tx, playerId: string, stored: number, facts: Facts): Promise<number> {
  const step = stepFrom(stored, facts);
  if (step > stored) await db.update(players).set({ journeyStep: sql`greatest(${players.journeyStep}, ${step})` }).where(eq(players.id, playerId));
  return step;
}

export async function hasFeature(db: Db | Tx, playerId: string, feature: Feature): Promise<boolean> {
  const stored = await storedStep(db, playerId);
  if (openAt(stored).includes(feature)) return true;
  const { facts } = await loadSnapshot(db, playerId);
  return openWith(await advance(db, playerId, stored, facts), facts).includes(feature);
}
export async function requireFeature(db: Db | Tx, playerId: string, feature: Feature) {
  if (await hasFeature(db, playerId, feature)) return;
  throw new AppError(403, 'feature_locked', `${FEATURE_NAMES[feature]} will open later. First: ${lockText(feature)}`);
}

export function journeyView(at: number, facts: Facts): JourneyView {
  const step = JOURNEY[at];
  return {
    open: openWith(at, facts),
    step: step ? {
      id: step.id, at: at + 1, of: JOURNEY.length, title: step.title, task: step.task, tip: step.tip, to: step.to,
      progress: Math.min(step.target, step.measure(facts)), target: step.target,
    } : null,
  };
}
