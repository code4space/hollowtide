import { eq } from 'drizzle-orm';
import { JOURNEY } from '../../src/content/journey.js';
import type { Db, Tx } from '../../src/db/client.js';
import { players } from '../../src/db/schema.js';

// For accounts that are not here to learn
export const finishGuide = (db: Db | Tx, playerId: string) =>
  db.update(players).set({ journeyStep: JOURNEY.length }).where(eq(players.id, playerId));
