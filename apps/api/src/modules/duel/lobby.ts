import { randomInt } from 'node:crypto';
import { and, eq, gt, isNull, or } from 'drizzle-orm';
import {
  CODE_LENGTH, CODE_LETTERS, DUEL_LEVEL, DUEL_PRIZES, DUEL_ROUNDS, INVITE_MINUTES, PAID_DUELS_PER_DAY,
} from '../../content/duels.js';
import type { DuelLobbyView, InviteToDuelBody, JoinDuelBody } from '@hollowtide/contracts';
import type { Db } from '../../db/client.js';
import { duelInvites, players } from '../../db/schema.js';
import { conflict, notFound, rejected } from '../../http/errors.js';
import type { Live } from '../../live/live.js';
import { friendship } from '../friends/service.js';
import { duelTeam } from './match.js';
import { paidDuels } from './settle.js';
import { duelist } from './view.js';

const newCode = () => Array.from({ length: CODE_LENGTH }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join('');
const stillOpen = () => gt(duelInvites.expiresAt, new Date());
const timeLeft = (until: Date) => Math.max(0, until.getTime() - Date.now());
const ringUp = ({ hub }: Live, ids: (string | null)[]) => { for (const id of ids) if (id) hub.send(id, { t: 'changed', what: 'lobby' }); };

export async function lobbyView(db: Db, { room }: Live, playerId: string): Promise<DuelLobbyView> {
  const [[me], [mine], calls, paid] = await Promise.all([
    db.select().from(players).where(eq(players.id, playerId)),
    db.select({ code: duelInvites.code, expiresAt: duelInvites.expiresAt, friend: players.username }).from(duelInvites)
      .leftJoin(players, eq(players.id, duelInvites.guestId)).where(and(eq(duelInvites.hostId, playerId), stillOpen())),
    db.select({ id: duelInvites.id, code: duelInvites.code, expiresAt: duelInvites.expiresAt, username: players.username, titleId: players.titleId, flag: players.flag, rating: players.rating })
      .from(duelInvites).innerJoin(players, eq(players.id, duelInvites.hostId)).where(and(eq(duelInvites.guestId, playerId), stillOpen())),
    paidDuels(db, playerId),
  ]);
  return {
    rating: me!.rating, record: { wins: me!.duelsWon, losses: me!.duelsLost }, level: DUEL_LEVEL, turnTime: room.clock.turn, roundLimit: DUEL_ROUNDS,
    prizes: DUEL_PRIZES, paidLeft: Math.max(0, PAID_DUELS_PER_DAY - paid), paidPerDay: PAID_DUELS_PER_DAY, searching: room.searchTime(playerId),
    invite: mine ? { code: mine.code, friend: mine.friend, expiresIn: timeLeft(mine.expiresAt) } : null,
    calls: calls.map(({ id, code, expiresAt, ...host }) => ({ id, code, from: duelist(host), expiresIn: timeLeft(expiresAt) })),
  };
}

export async function invite(db: Db, live: Live, playerId: string, { creatureIds, friendshipId }: InviteToDuelBody) {
  const species = await duelTeam(db, playerId, creatureIds);
  const friend = friendshipId ? await friendship(db, playerId, friendshipId) : null;
  if (friend && !friend.accepted) throw rejected('not_friends_yet', 'They have not accepted your request yet');
  if (friend && !live.hub.isPresent(friend.otherId)) throw conflict('friend_away', 'Your friend is not here right now');
  if (live.room.isDueling(playerId)) throw conflict('duel_active', 'Finish your duel first');
  live.room.mustBeHere(playerId);
  const replaced = await withdraw(db, playerId);
  const values = { guestId: friend?.otherId ?? null, code: newCode(), species, expiresAt: new Date(Date.now() + INVITE_MINUTES * 60_000) };
  await db.insert(duelInvites).values({ hostId: playerId, ...values }).onConflictDoUpdate({ target: duelInvites.hostId, set: values });
  ringUp(live, [values.guestId, ...replaced]);
}

async function withdraw(db: Db, hostId: string): Promise<(string | null)[]> {
  const gone = await db.delete(duelInvites).where(eq(duelInvites.hostId, hostId)).returning({ guestId: duelInvites.guestId });
  return gone.map(({ guestId }) => guestId);
}

export const cancelInvite = async (db: Db, live: Live, playerId: string) => ringUp(live, await withdraw(db, playerId));

export async function declineCall(db: Db, live: Live, playerId: string, id: string) {
  const gone = await db.delete(duelInvites).where(and(eq(duelInvites.id, id), eq(duelInvites.guestId, playerId))).returning({ hostId: duelInvites.hostId });
  ringUp(live, gone.map(({ hostId }) => hostId));
}

export async function joinDuel(db: Db, live: Live, playerId: string, { creatureIds, code }: JoinDuelBody) {
  const species = await duelTeam(db, playerId, creatureIds);
  const [open] = await db.select().from(duelInvites)
    .where(and(eq(duelInvites.code, code), stillOpen(), or(isNull(duelInvites.guestId), eq(duelInvites.guestId, playerId))));
  if (!open) throw notFound('That code is not open any more');
  if (open.hostId === playerId) throw rejected('own_code', 'That is your own code. Send it to someone else');
  if (!live.hub.isPresent(open.hostId)) throw conflict('host_away', 'The other player is not here right now');
  live.room.mustBeHere(playerId);
  await live.room.start('friendly', [{ playerId: open.hostId, species: open.species }, { playerId, species }]);
}
