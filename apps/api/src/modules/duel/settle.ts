import { and, asc, countDistinct, eq, inArray, like } from 'drizzle-orm';
import { DUEL_PRIZES, PAID_DUELS_PER_DAY, PAID_FROM_ROUND } from '../../content/duels.js';
import type { Balances } from '@hollowtide/contracts';
import type { Db, Tx } from '../../db/client.js';
import { duelSeats, ledger, players, type DuelRow } from '../../db/schema.js';
import { grantReward } from '../../economy/ledger.js';
import { foeOf } from '../../engine/rules.js';
import { dayOf } from '../journal/calendar.js';
import { ratingGain } from './rating.js';

const SOURCE = 'duel';
const keyFor = (day: string, opponentId = '') => `${SOURCE}:${day}:${opponentId}`;

// Always in the same order, so two locks cannot cross
export const lockPlayers = (tx: Tx, ids: string[]) =>
  tx.select().from(players).where(inArray(players.id, ids)).orderBy(asc(players.id)).for('update');

export async function paidDuels(db: Db | Tx, playerId: string, day = dayOf().id): Promise<number> {
  const [row] = await db.select({ value: countDistinct(ledger.key) }).from(ledger)
    .where(and(eq(ledger.playerId, playerId), eq(ledger.source, SOURCE), like(ledger.key, `${keyFor(day)}%`)));
  return row!.value;
}

// One key per opponent and day, whoever wins
async function pay(tx: Tx, playerId: string, opponentId: string, day: string, prize: Partial<Balances>): Promise<Partial<Balances>> {
  if ((await paidDuels(tx, playerId, day)) >= PAID_DUELS_PER_DAY) return {};
  return (await grantReward(tx, playerId, prize, SOURCE, keyFor(day, opponentId))) ? prize : {};
}

export async function settleDuel(tx: Tx, { id, counted, createdAt, ending, state: { winner, round } }: DuelRow, playerIds: [string, string]) {
  await tx.update(duelSeats).set({ active: false }).where(eq(duelSeats.duelId, id));
  if (!counted || winner === null) return;

  const rows = await lockPlayers(tx, playerIds);
  const rowOf = (side: 0 | 1) => rows.find((row) => row.id === playerIds[side])!;
  const [won, lost] = [rowOf(winner), rowOf(foeOf(winner))];
  const change = ratingGain(won.rating, lost.rating);
  await tx.update(players).set({ rating: won.rating + change, duelsWon: won.duelsWon + 1 }).where(eq(players.id, won.id));
  await tx.update(players).set({ rating: lost.rating - change, duelsLost: lost.duelsLost + 1 }).where(eq(players.id, lost.id));

  const day = dayOf(createdAt).id;
  const longEnough = round >= PAID_FROM_ROUND;
  const spoils = longEnough ? await pay(tx, won.id, lost.id, day, DUEL_PRIZES.win) : {};
  const comfort = longEnough && ending === 'battle' ? await pay(tx, lost.id, won.id, day, DUEL_PRIZES.loss) : {};
  for (const [side, ratingChange, balances] of [[winner, change, spoils], [foeOf(winner), -change, comfort]] as const) {
    await tx.update(duelSeats).set({ ratingChange, rewards: { balances, trainerExp: 0, creatures: [], exiled: null, story: [], summary: [], stirring: [] } })
      .where(and(eq(duelSeats.duelId, id), eq(duelSeats.side, side)));
  }
}
