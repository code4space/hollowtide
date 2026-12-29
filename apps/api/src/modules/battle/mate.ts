import { eq } from 'drizzle-orm';
import type { BattleStep, MateView, Stance } from '@hollowtide/contracts';
import type { Facts } from '../../content/goals.js';
import { openWith } from '../../content/journey.js';
import { BY_HAND, noteFor, opensWith, STANCES } from '../../content/mate.js';
import type { Db, Tx } from '../../db/client.js';
import { towerRuns, type BattleRow } from '../../db/schema.js';
import { decide } from '../../engine/pilot.js';
import { activeUnit } from '../../engine/rules.js';
import { conflict } from '../../http/errors.js';
import { requireFeature, stepFrom } from '../guide/progress.js';
import { loadSnapshot } from '../journal/snapshot.js';

async function isNewFloor(tx: Db | Tx, runId: string, { towerBest }: Facts): Promise<boolean> {
  const [run] = await tx.select({ floor: towerRuns.floor }).from(towerRuns).where(eq(towerRuns.id, runId));
  return run!.floor > towerBest;
}
// The first mate only fights what the player has beaten
async function blockedIn(tx: Db | Tx, { state, mode, trial, dive, islandId, towerRunId }: BattleRow, facts: Facts): Promise<string | null> {
  if (state.drill || mode === 'practice') return BY_HAND.drill;
  if (trial || mode === 'trial') return BY_HAND.trial;
  if (mode === 'highStakes') return BY_HAND.highStakes;
  if (dive) return facts.depth(dive.id) < dive.depth ? BY_HAND.sleeper : null;
  if (towerRunId) return await isNewFloor(tx, towerRunId, facts) ? BY_HAND.spire : null;
  return state.boss && islandId && !facts.finished(islandId) ? BY_HAND.warden : null;
}

export async function mateView(tx: Db | Tx, row: BattleRow): Promise<MateView | null> {
  if (row.status !== 'active') return null;
  const { journeyStep, facts } = await loadSnapshot(tx, row.playerId);
  if (!openWith(stepFrom(journeyStep, facts), facts).includes('mate')) return null;
  const beaten = facts.tally('wardensBeaten');
  return {
    stances: STANCES.map((stance) => {
      const open = beaten >= stance.wardens;
      return { id: stance.id, name: stance.name, text: stance.text, open, opensWith: open ? null : opensWith(stance) };
    }),
    blocked: await blockedIn(tx, row, facts),
  };
}

export async function chosenByMate(tx: Tx, row: BattleRow, stance: Stance): Promise<NonNullable<BattleStep['mate']>> {
  await requireFeature(tx, row.playerId, 'mate');
  const { stances, blocked } = (await mateView(tx, row))!;
  if (blocked) throw conflict('mate_blocked', blocked);
  const { open, opensWith: needed } = stances.find(({ id }) => id === stance)!;
  if (!open) throw conflict('stance_closed', `${needed} first`);
  const unit = activeUnit(row.state)!;
  const { action, reason, about } = decide(row.state, unit, stance);
  // The version moves with every decision, so no line comes twice in a row
  return { action, why: noteFor(reason, { me: unit.name, about: about?.name }, row.version) };
}
