import { eq } from 'drizzle-orm';
import type { BattleStep, PracticeBoard, PracticeId, PracticeResult, Rehearsal } from '@hollowtide/contracts';
import { openAt } from '../../content/journey.js';
import { getLesson, LESSONS } from '../../content/practice.js';
import { skillsFor } from '../../content/skills.js';
import { getSpecies, speciesNamed } from '../../content/species.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { players } from '../../db/schema.js';
import { unitSetup } from '../../engine/setup.js';
import { creatureStats } from '../../engine/stats.js';
import { rejected } from '../../http/errors.js';
import { openBattle } from '../battle/service.js';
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
    lessons: LESSONS.map(({ id, title, text, feature, reward, fight }) => ({ id, title, text, feature, reward, battle: Boolean(fight), open: open.includes(feature), done: player!.practised.includes(id) })),
  };
}

// The ultimate, or one of its skills
export async function rehearseMove(db: Db, playerId: string, creatureId: string, skillId?: string): Promise<Rehearsal> {
  const species = getSpecies((await ownedCreature(db, playerId, creatureId)).speciesId);
  if (skillId && !skillsFor(species).some(({ id }) => id === skillId)) throw rejected('unknown_skill', 'This Familiar does not know that skill');
  return rehearse(species, { skillId });
}

const fighter = (level: number) => (name: string) => {
  const species = speciesNamed(name);
  return unitSetup(species, level, creatureStats(species, level, 1, 'even'));
};
export const startLesson = (db: Db, random: Random, playerId: string, lessonId: PracticeId): Promise<BattleStep> => withPlayer(db, playerId, async (tx, player) => {
  const { fight, feature } = getLesson(lessonId);
  await requireFeature(tx, playerId, feature);
  if (!fight) throw rejected('no_fight', 'Nobody fights in this lesson');
  const { team, foes, level, foeLevel, commands, ahead, weather } = fight;
  return openBattle(tx, random, player, { mode: 'practice', lesson: lessonId, team: team.map(fighter(level)), foes: foes.map(fighter(foeLevel)), grade: 'trainer', commands, ahead, weather });
});
// Fights end their own lesson
export const endLesson = (db: Db, playerId: string, lessonId: PracticeId): Promise<PracticeResult> => withPlayer(db, playerId, async (tx, player) => {
  const { fight, feature } = getLesson(lessonId);
  await requireFeature(tx, playerId, feature);
  if (fight) throw rejected('fight_first', 'Win the practice fight to finish this lesson');
  const balances = await finishLesson(tx, player, lessonId);
  return { board: await practiceBoard(tx, playerId), balances };
});
