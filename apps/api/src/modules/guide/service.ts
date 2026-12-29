import type { GuideView, LandmarkResult } from '@hollowtide/contracts';
import { LANDMARKS } from '../../content/cove.js';
import { FEATURES, FEATURE_NAMES, JOURNEY, lockText, openWith } from '../../content/journey.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { notFound } from '../../http/errors.js';
import { landmarkKey, raiseTo } from '../journal/counters.js';
import { loadSnapshot } from '../journal/snapshot.js';
import { advance, journeyView } from './progress.js';

export async function guideView(db: Db | Tx, playerId: string): Promise<GuideView> {
  const { facts, journeyStep } = await loadSnapshot(db, playerId);
  const at = await advance(db, playerId, journeyStep, facts);
  const open = openWith(at, facts);
  return {
    journey: journeyView(at, facts),
    lessons: JOURNEY.map(({ id, title, lesson, opens }, i) => ({ id, title, feature: opens[0] ?? null, text: i <= at ? lesson : [], state: i < at ? 'done' : i === at ? 'now' : 'ahead' })),
    locks: FEATURES.filter((feature) => !open.includes(feature)).map((feature) => ({ feature, name: FEATURE_NAMES[feature], opensWith: lockText(feature) })),
  };
}

export const lookAt = (db: Db, playerId: string, landmarkId: string): Promise<LandmarkResult> => withPlayer(db, playerId, async (tx) => {
  const text = Object.hasOwn(LANDMARKS, landmarkId) && LANDMARKS[landmarkId];
  if (!text) throw notFound('There is nothing there');
  await raiseTo(tx, playerId, landmarkKey(landmarkId), 1);
  return { ...(await guideView(tx, playerId)), text };
});
