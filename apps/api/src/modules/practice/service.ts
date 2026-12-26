import { eq } from 'drizzle-orm';
import type { BattleStep, PracticeBoard, PracticeId, PracticeResult, Rehearsal } from '@hollowtide/contracts';
import { DRILLS } from '../../content/drills/index.js';
import { DRILL_STEPS, openAt } from '../../content/journey.js';
import { getLesson, LESSONS } from '../../content/practice.js';
import { skillsFor } from '../../content/skills.js';
import { getSpecies } from '../../content/species.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { players } from '../../db/schema.js';
import { openDrill } from '../../engine/drills/index.js';
import { rejected } from '../../http/errors.js';
import { layDown } from '../battle/service.js';
import type { Random } from '../gacha/odds.js';
import { advance, requireFeature } from '../guide/progress.js';
import { loadSnapshot } from '../journal/snapshot.js';
import { ownedCreature } from '../roster/service.js';
import { finishLesson } from './progress.js';
import { rehearse } from './rehearsal.js';

export async function practiceBoard(db: Db | Tx, playerId: string): Promise<PracticeBoard> {
  const { facts, journeyStep } = await loadSnapshot(db, playerId);
  const open = openAt(await advance(db, playerId, journeyStep, facts));
  const [player] = await db.select({ practised: players.practised }).from(players).where(eq(players.id, playerId));
  return {
    lessons: LESSONS.map((lesson) => ({
      ...lesson, battle: lesson.id in DRILLS, guided: lesson.id in DRILL_STEPS, open: open.includes(lesson.feature), done: player!.practised.includes(lesson.id),
    })),
  };
}

// The ultimate, or one of its skills
export async function rehearseMove(db: Db, playerId: string, creatureId: string, skillId?: string): Promise<Rehearsal> {
  const species = getSpecies((await ownedCreature(db, playerId, creatureId)).speciesId);
  if (skillId && !skillsFor(species).some(({ id }) => id === skillId)) throw rejected('unknown_skill', 'This Familiar does not know that skill');
  return rehearse(species, { skillId });
}

export const startLesson = (db: Db, random: Random, playerId: string, lessonId: PracticeId): Promise<BattleStep> => withPlayer(db, playerId, async (tx, player) => {
  await requireFeature(tx, playerId, getLesson(lessonId).feature);
  if (!DRILLS[lessonId]) throw rejected('no_fight', 'Nobody fights in this lesson');
  return layDown(tx, random, player, openDrill(lessonId), { mode: 'practice', lesson: lessonId });
});
// Fights end their own lesson
export const endLesson = (db: Db, playerId: string, lessonId: PracticeId): Promise<PracticeResult> => withPlayer(db, playerId, async (tx, player) => {
  await requireFeature(tx, playerId, getLesson(lessonId).feature);
  if (DRILLS[lessonId]) throw rejected('fight_first', 'Play this lesson to its end to finish it');
  const balances = await finishLesson(tx, player, lessonId);
  return { board: await practiceBoard(tx, playerId), balances };
});
