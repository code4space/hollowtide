import { eq } from 'drizzle-orm';
import type { PracticeId } from '@hollowtide/contracts';
import { getLesson } from '../../content/practice.js';
import type { Tx } from '../../db/client.js';
import { players, type PlayerRow } from '../../db/schema.js';
import { grantReward, type Amounts } from '../../economy/ledger.js';

// Pays once, and can be played for ever
export async function finishLesson(tx: Tx, { id: playerId, practised }: Pick<PlayerRow, 'id' | 'practised'>, lessonId: PracticeId): Promise<Amounts> {
  if (practised.includes(lessonId)) return {};
  const { reward } = getLesson(lessonId);
  await tx.update(players).set({ practised: [...practised, lessonId] }).where(eq(players.id, playerId));
  await grantReward(tx, playerId, reward, 'practice', `practice:${lessonId}`);
  return reward;
}
