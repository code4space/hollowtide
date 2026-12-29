import { and, eq } from 'drizzle-orm';
import type { BattleRewards, StoryLine } from '@hollowtide/contracts';
import { AMBER_FINDS } from '../../content/amber.js';
import { commandTaughtBy } from '../../content/captain.js';
import { getNode, type IslandNode } from '../../content/islands.js';
import type { Db, Tx } from '../../db/client.js';
import { expeditions, islandProgress, type ExpeditionRow, type IslandProgressRow } from '../../db/schema.js';
import { combined, grantReward, type Amounts } from '../../economy/ledger.js';
import type { BattleState } from '../../engine/types.js';
import { count } from '../journal/counters.js';
import { afterBattle } from '../journey/team.js';
import { giveKeepsake } from './keepsakes.js';
import { tripOf, withWalked } from './travel.js';

export interface NodeResult { balances: Amounts; story: StoryLine[]; learned?: BattleRewards['learned'] }

const untouched = (playerId: string, islandId: string): IslandProgressRow => ({ playerId, islandId, cleared: [], revealed: [], completed: false });
function lessonOf(islandId: string): BattleRewards['learned'] {
  const command = commandTaughtBy(islandId);
  return command && { id: command.id, name: command.name, description: command.description };
}
const merged = <T>(old: T[], added: T[]) => [...new Set([...old, ...added])];

export async function progressOn(db: Db | Tx, playerId: string, islandId: string): Promise<IslandProgressRow> {
  const [row] = await db.select().from(islandProgress).where(and(eq(islandProgress.playerId, playerId), eq(islandProgress.islandId, islandId)));
  return row ?? untouched(playerId, islandId);
}
export async function allProgress(db: Db | Tx, playerId: string): Promise<(islandId: string) => IslandProgressRow> {
  const rows = await db.select().from(islandProgress).where(eq(islandProgress.playerId, playerId));
  return (islandId) => rows.find((row) => row.islandId === islandId) ?? untouched(playerId, islandId);
}

export async function clearNode(tx: Tx, expedition: ExpeditionRow, node: IslandNode, reveals: string[] = []): Promise<NodeResult> {
  const { id, playerId, islandId } = expedition;
  const progress = await progressOn(tx, playerId, islandId);
  const first = !progress.cleared.includes(node.id);
  const next = {
    cleared: merged(progress.cleared, [node.id]), revealed: merged(progress.revealed, [...(node.lights ?? []), ...reveals]),
    completed: progress.completed || node.kind === 'warden',
  };
  await tx.insert(islandProgress).values({ playerId, islandId, ...next })
    .onConflictDoUpdate({ target: [islandProgress.playerId, islandProgress.islandId], set: next });
  const travel = withWalked(tripOf(expedition), node.id);
  await updateExpedition(tx, id, { travel });
  // Strolls without a fight fill no missions
  const earned = first || travel.walked!.some((walked) => getNode(islandId, walked).fight);
  if (earned) await count(tx, playerId, {
    placesCleared: 1, campsReached: node.kind === 'camp' ? 1 : 0, choicesMade: node.choices ? 1 : 0,
    rivalsBeaten: node.fight?.grade === 'trainer' ? 1 : 0, secretsFound: first && (node.hidden || node.epilogue) ? 1 : 0,
    [AMBER_FINDS.warden]: first && node.kind === 'warden' ? 1 : 0,
  });
  const amounts = (first ? node.first : node.repeat) ?? {};
  const key = first ? `adventure:${islandId}:${node.id}:first` : `expedition:${id}:${node.id}`;
  const paid = await grantReward(tx, playerId, amounts, 'adventure', key);
  const keepsake = await giveKeepsake(tx, playerId, islandId, node, first);
  const learned = next.completed && !progress.completed ? lessonOf(islandId) : undefined;
  return { balances: combined(paid ? amounts : {}, keepsake), story: node.after ?? [], ...(learned && { learned }) };
}

export async function settleExpeditionBattle(tx: Tx, expeditionId: string, state: BattleState): Promise<NodeResult> {
  const [expedition] = await tx.select().from(expeditions).where(eq(expeditions.id, expeditionId));
  if (state.winner !== 0) {
    await updateExpedition(tx, expeditionId, { status: 'failed' });
    return { balances: {}, story: [] };
  }
  const node = getNode(expedition!.islandId, expedition!.nodeId!);
  await updateExpedition(tx, expeditionId, {
    team: expedition!.team.map((member) => afterBattle(member, state)), resolved: true,
    status: node.kind === 'warden' ? 'finished' : 'active',
  });
  return clearNode(tx, expedition!, node);
}

export async function updateExpedition(tx: Tx, id: string, values: Partial<ExpeditionRow>): Promise<ExpeditionRow> {
  const [row] = await tx.update(expeditions).set({ ...values, updatedAt: new Date() }).where(eq(expeditions.id, id)).returning();
  return row!;
}
