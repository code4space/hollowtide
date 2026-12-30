import { and, asc, count, eq, or, sql } from 'drizzle-orm';
import { FRIEND_LIMIT } from '../../content/duels.js';
import { titleName } from '../../content/titles.js';
import type { FriendRequestView, FriendsView, FriendView } from '@hollowtide/contracts';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { friendships, players } from '../../db/schema.js';
import { notFound, rejected } from '../../http/errors.js';
import type { Live } from '../../live/live.js';
import { duelist } from '../duel/view.js';

const includes = (playerId: string) => or(eq(friendships.senderId, playerId), eq(friendships.receiverId, playerId));
const otherOf = ({ senderId, receiverId }: { senderId: string; receiverId: string }, playerId: string) => (senderId === playerId ? receiverId : senderId);
const tellBoth = ({ hub }: Live, ...ids: string[]) => { for (const id of ids) hub.send(id, { t: 'changed', what: 'friends' }); };

export async function friendIds(db: Db, playerId: string): Promise<string[]> {
  const rows = await db.select().from(friendships).where(and(includes(playerId), friendships.accepted));
  return rows.map((row) => otherOf(row, playerId));
}

export async function friendsView(db: Db, { hub, room }: Live, playerId: string): Promise<FriendsView> {
  const rows = await db.select({
    id: friendships.id, accepted: friendships.accepted, senderId: friendships.senderId,
    playerId: players.id, username: players.username, titleId: players.titleId, flag: players.flag, rating: players.rating, trainerLevel: players.trainerLevel,
  }).from(friendships)
    .innerJoin(players, eq(players.id, sql`case when ${friendships.senderId} = ${playerId} then ${friendships.receiverId} else ${friendships.senderId} end`))
    .where(includes(playerId)).orderBy(asc(sql`lower(${players.username})`));
  const statusOf = (id: string): FriendView['status'] => (room.isDueling(id) ? 'dueling' : hub.isPresent(id) ? 'online' : 'offline');
  // Strangers only see a name and a title
  const request = ({ id, username, titleId }: (typeof rows)[number]): FriendRequestView => ({ id, username, title: titleName(titleId) });
  const pending = rows.filter(({ accepted }) => !accepted);
  return {
    friends: rows.filter(({ accepted }) => accepted).map((row) => ({ ...duelist(row), id: row.id, trainerLevel: row.trainerLevel, status: statusOf(row.playerId) })),
    received: pending.filter(({ senderId }) => senderId !== playerId).map(request),
    sent: pending.filter(({ senderId }) => senderId === playerId).map(request),
  };
}

async function isFull(tx: Tx, playerId: string) {
  const [total] = await tx.select({ value: count() }).from(friendships).where(includes(playerId));
  return total!.value >= FRIEND_LIMIT;
}

export async function addFriend(db: Db, live: Live, playerId: string, username: string) {
  const [other] = await db.select({ id: players.id }).from(players).where(eq(sql`lower(${players.username})`, username.toLowerCase()));
  if (!other) throw notFound('Nobody goes by that name');
  if (other.id === playerId) throw rejected('that_is_you', 'That is your own name');
  await withPlayer(db, playerId, async (tx) => {
    const [known] = await tx.select().from(friendships).where(and(includes(playerId), includes(other.id)));
    if (known?.accepted) throw rejected('already_friends', 'You are already friends');
    if (known?.senderId === playerId) throw rejected('already_asked', 'You already asked. Now it is up to them');
    // Both asked, so both agree
    if (known) return void await tx.update(friendships).set({ accepted: true }).where(eq(friendships.id, known.id));
    if (await isFull(tx, playerId)) throw rejected('too_many_friends', `Your list is full at ${FRIEND_LIMIT} names`);
    if (await isFull(tx, other.id)) throw rejected('their_list_is_full', 'Their list is full');
    await tx.insert(friendships).values({ senderId: playerId, receiverId: other.id }).onConflictDoNothing();
  });
  tellBoth(live, playerId, other.id);
}

export async function friendship(db: Db | Tx, playerId: string, id: string) {
  const [row] = await db.select().from(friendships).where(and(eq(friendships.id, id), includes(playerId)));
  if (!row) throw notFound('That name is not on your list');
  return { ...row, otherId: otherOf(row, playerId) };
}

export async function acceptFriend(db: Db, live: Live, playerId: string, id: string) {
  const { otherId, receiverId } = await friendship(db, playerId, id);
  if (receiverId !== playerId) throw rejected('not_yours_to_accept', 'They have to accept this one');
  await db.update(friendships).set({ accepted: true }).where(eq(friendships.id, id));
  tellBoth(live, playerId, otherId);
}

// Declines, withdraws or parts ways
export async function removeFriend(db: Db, live: Live, playerId: string, id: string) {
  const { otherId } = await friendship(db, playerId, id);
  await db.delete(friendships).where(eq(friendships.id, id));
  tellBoth(live, playerId, otherId);
}
