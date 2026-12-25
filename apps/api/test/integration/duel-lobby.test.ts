import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DUEL_PRIZES } from '../../src/content/duels.js';
import { duelInvites, duels, friendships, ledger, players } from '../../src/db/schema.js';
import { tidy } from '../../src/db/tidy.js';
import type { Challenger } from '../../src/modules/duel/match.js';
import { openArena, until, type Arena, type Entrant } from './duel-kit.js';

let arena: Arena;
beforeAll(async () => { arena = await openArena(); });
afterAll(() => arena.close());

const lobbyOf = async (player: Entrant) => (await player.call('GET', '/duels/lobby')).body;
const setRating = (player: Entrant, rating: number) => arena.game.db.update(players).set({ rating }).where(eq(players.id, player.id));
const paidTo = async (player: Entrant) => (await arena.game.db.select().from(ledger).where(eq(ledger.playerId, player.id))).filter(({ source }) => source === 'duel');
async function befriend(a: Entrant, b: Entrant): Promise<string> {
  await a.call('POST', '/friends', { username: b.username });
  return (await b.call('POST', '/friends', { username: a.username })).body.friends[0].id;
}

describe('the ranked queue', () => {
  it('pairs players of similar rating and leaves the rest waiting', async () => {
    const [near, far, rival] = [await arena.enter(), await arena.enter(), await arena.enter()];
    await setRating(far, 1900);
    for (const player of [near, far]) await player.call('POST', '/duels/search', { creatureIds: player.team });
    expect((await lobbyOf(near)).searching).toBeGreaterThanOrEqual(0);
    await rival.call('POST', '/duels/search', { creatureIds: rival.team });
    await until(async () => (await near.current()) && (await rival.current()), 'the pair');
    expect((await near.current())!).toMatchObject({ kind: 'ranked', counted: true, opponent: { username: rival.username } });
    expect(await far.current()).toBeNull();
    expect((await far.call('DELETE', '/duels/search')).body.searching).toBeNull();
    expect(await near.call('POST', '/duels/search', { creatureIds: near.team })).toMatchObject({ status: 409, body: { error: { code: 'duel_active' } } });
  });

  it('needs an open line, a full team, and forgets players who leave', async () => {
    const quiet = await arena.enter(false);
    const search = (creatureIds: string[]) => quiet.call('POST', '/duels/search', { creatureIds });
    expect(await search(quiet.team)).toMatchObject({ status: 409, body: { error: { code: 'not_connected' } } });
    await quiet.connect();
    expect((await search(quiet.team.slice(1))).status).toBe(400);
    expect((await search([quiet.team[0]!, quiet.team[0]!, quiet.team[1]!])).status).toBeGreaterThanOrEqual(400);
    const stranger = await arena.enter(false);
    expect((await search(stranger.team)).status).toBeGreaterThanOrEqual(400);
    expect((await search(quiet.team)).status).toBe(200);
    await quiet.leave();
    expect((await lobbyOf(quiet)).searching).toBeNull();
  });
});

describe('rating and prizes', () => {
  it('moves rating and pays once per pair and day, however often two accounts trade wins', async () => {
    const [a, b] = [await arena.enter(), await arena.enter()];
    expect(await arena.meet(a, b, 'ranked')).toMatchObject({ counted: true });
    const { won, lost } = await arena.finish(a, b);
    expect(won).toMatchObject({ result: { ending: 'battle', ratingChange: 16 }, battle: { rewards: { balances: DUEL_PRIZES.win, creatures: [], trainerExp: 0 } } });
    expect(lost).toMatchObject({ result: { ratingChange: -16 }, battle: { rewards: { balances: DUEL_PRIZES.loss } } });
    expect(await lobbyOf(a)).toMatchObject({ rating: 1016, record: { wins: 1, losses: 0 }, paidLeft: 4 });
    const purses = [await paidTo(a), await paidTo(b)];

    for (const kind of ['ranked', 'friendly'] as const) {
      const again = await meetAgain(a, b, kind);
      expect(again).toMatchObject({ kind, counted: false });
      expect((await arena.finish(b, a)).won).toMatchObject({ result: { ratingChange: 0 }, battle: { rewards: null } });
    }
    expect([await paidTo(a), await paidTo(b)]).toEqual(purses);
    expect(await lobbyOf(b)).toMatchObject({ rating: 984, record: { wins: 0, losses: 1 } });
  });

  it('pays nothing for duels that end too early, or to the one who quits', async () => {
    const [a, b, c] = [await arena.enter(), await arena.enter(), await arena.enter()];
    await arena.meet(a, b, 'ranked');
    expect((await arena.finish(a, b, 1)).won).toMatchObject({ result: { ratingChange: 16 }, battle: { rewards: { balances: {} } } });
    await setRating(c, 1016);
    const { id } = await arena.meet(a, c, 'ranked');
    await arena.rig(id, (state) => { state.round = 6; });
    const { body } = await c.call('POST', `/duels/${id}/forfeit`);
    expect(body.duel).toMatchObject({ result: { ending: 'forfeit', ratingChange: -16 }, battle: { rewards: { balances: {} } } });
    expect((await a.current())!.battle.rewards!.balances).toEqual(DUEL_PRIZES.win);
  });

  it('stops paying after five paid duels in a day', async () => {
    const star = await arena.enter();
    const today = new Date().toISOString().slice(0, 10);
    await arena.game.db.insert(ledger).values(Array.from({ length: 5 }, (_, i) => ({ playerId: star.id, resource: 'dust' as const, delta: 1, source: 'duel', key: `duel:day:${today}:${i}` })));
    expect((await lobbyOf(star)).paidLeft).toBe(0);
    const rival = await arena.enter();
    await arena.meet(star, rival, 'ranked');
    const { won, lost } = await arena.finish(star, rival);
    expect(won).toMatchObject({ result: { ratingChange: 16 }, battle: { rewards: { balances: {} } } });
    expect(lost.battle.rewards!.balances).toEqual(DUEL_PRIZES.loss);
  });
});

// The queue would first wait for someone new
async function meetAgain(a: Entrant, b: Entrant, kind: 'ranked' | 'friendly') {
  if (kind === 'friendly') return arena.meet(a, b);
  await arena.live.room.start('ranked', [a, b].map(({ id }) => ({ playerId: id, species: [2101, 2104, 2202] })) as [Challenger, Challenger]);
  return (await a.current())!;
}

describe('invites', () => {
  it('opens a private duel to whoever has the code, once', async () => {
    const [host, guest, late] = [await arena.enter(), await arena.enter(), await arena.enter()];
    const { invite } = (await host.call('POST', '/duels/invite', { creatureIds: host.team, friendshipId: null })).body;
    expect(invite).toMatchObject({ code: expect.stringMatching(/^[A-Z2-9]{6}$/), friend: null });
    const join = (player: Entrant, code: string) => player.call('POST', '/duels/join', { creatureIds: player.team, code });
    expect(await join(host, invite.code)).toMatchObject({ status: 422, body: { error: { code: 'own_code' } } });
    expect((await join(guest, 'AAAAAA')).status).toBe(404);
    expect((await join(guest, 'nope')).status).toBe(400);
    expect((await join(guest, ` ${invite.code.toLowerCase()} `)).status).toBe(200);
    expect(await host.current()).toMatchObject({ kind: 'friendly', opponent: { username: guest.username } });
    expect((await join(late, invite.code)).status).toBe(404);
    expect((await lobbyOf(host)).invite).toBeNull();
  });

  it('calls a friend, who may decline, and only the friend can answer', async () => {
    const [host, friend, other] = [await arena.enter(), await arena.enter(), await arena.enter()];
    const friendshipId = await befriend(host, friend);
    const call = () => host.call('POST', '/duels/invite', { creatureIds: host.team, friendshipId });
    const heardBefore = friend.heard.length;
    const { invite } = (await call()).body;
    expect(invite.friend).toBe(friend.username);
    await until(() => friend.heard.slice(heardBefore).some((event) => event.t === 'changed' && event.what === 'lobby'), 'the call');
    const { calls } = await lobbyOf(friend);
    expect(calls).toMatchObject([{ code: invite.code, from: { username: host.username, rating: 1000 } }]);
    expect((await other.call('POST', '/duels/join', { creatureIds: other.team, code: invite.code })).status).toBe(404);
    await other.call('DELETE', `/duels/calls/${calls[0].id}`);
    expect((await lobbyOf(host)).invite).not.toBeNull();
    expect((await friend.call('DELETE', `/duels/calls/${calls[0].id}`)).body.calls).toEqual([]);
    expect((await lobbyOf(host)).invite).toBeNull();

    const again = (await call()).body.invite;
    expect((await friend.call('POST', '/duels/join', { creatureIds: friend.team, code: again.code })).status).toBe(200);
    expect((await host.current())!.opponent.username).toBe(friend.username);
  });

  it('refuses strangers, absent friends and absent hosts, and lets the host cancel', async () => {
    const [host, friend, stranger] = [await arena.enter(), await arena.enter(), await arena.enter()];
    const friendshipId = await befriend(host, friend);
    const invite = (by: Entrant, id: string | null) => by.call('POST', '/duels/invite', { creatureIds: by.team, friendshipId: id });
    expect((await invite(stranger, friendshipId)).status).toBe(404);
    await friend.leave();
    expect(await invite(host, friendshipId)).toMatchObject({ status: 409, body: { error: { code: 'friend_away' } } });
    const { code } = (await invite(host, null)).body.invite;
    await host.leave();
    expect(await stranger.call('POST', '/duels/join', { creatureIds: stranger.team, code })).toMatchObject({ status: 409, body: { error: { code: 'host_away' } } });
    expect((await host.call('DELETE', '/duels/invite')).body.invite).toBeNull();
  });
});

describe('friends', () => {
  it('asks, accepts, shows who is here and parts again', async () => {
    const [a, b] = [await arena.enter(), await arena.enter()];
    const asked = await a.call('POST', '/friends', { username: b.username.toUpperCase() });
    expect(asked.body).toMatchObject({ friends: [], sent: [{ username: b.username }], received: [] });
    const list = (await b.call('GET', '/friends')).body;
    expect(list).toMatchObject({ friends: [], sent: [], received: [{ username: a.username }] });
    expect(Object.keys(list.received[0]).sort()).toEqual(['id', 'title', 'username']);
    const { id } = list.received[0];
    expect((await a.call('POST', `/friends/${id}/accept`)).body.error.code).toBe('not_yours_to_accept');
    expect(await a.call('POST', '/duels/invite', { creatureIds: a.team, friendshipId: id })).toMatchObject({ status: 422, body: { error: { code: 'not_friends_yet' } } });
    expect((await b.call('POST', `/friends/${id}/accept`)).body.friends).toMatchObject([{ username: a.username, status: 'online', rating: 1000 }]);

    const before = b.heard.length;
    await a.leave();
    await until(() => b.heard.slice(before).some((event) => event.t === 'changed' && event.what === 'friends'), 'the news');
    expect((await b.call('GET', '/friends')).body.friends[0].status).toBe('offline');
    await a.connect();
    await arena.meet(a, b);
    expect((await b.call('GET', '/friends')).body.friends[0].status).toBe('dueling');
    expect((await b.call('DELETE', `/friends/${id}`)).body.friends).toEqual([]);
    expect((await a.call('GET', '/friends')).body.friends).toEqual([]);
  });

  it('refuses names that make no sense, and other people cannot touch a request', async () => {
    const [a, b, c] = [await arena.enter(), await arena.enter(), await arena.enter()];
    const ask = async (username: string) => { const { status, body } = await a.call('POST', '/friends', { username }); return [status, body.error?.code]; };
    expect(await ask('nobody_here')).toEqual([404, 'not_found']);
    expect(await ask(a.username)).toEqual([422, 'that_is_you']);
    await ask(b.username);
    expect(await ask(b.username)).toEqual([422, 'already_asked']);
    const { id } = (await b.call('GET', '/friends')).body.received[0];
    expect((await c.call('POST', `/friends/${id}/accept`)).status).toBe(404);
    expect((await c.call('DELETE', `/friends/${id}`)).status).toBe(404);
    await b.call('POST', `/friends/${id}/accept`);
    expect(await ask(b.username)).toEqual([422, 'already_friends']);
  });

  it('stops at a hundred names', async () => {
    const [popular, hopeful] = [await arena.enter(false), await arena.enter(false)];
    const crowd = await arena.game.db.insert(players).values(Array.from({ length: 100 }, (_, i) => ({ username: `crowd_${i}`, passwordHash: 'x' }))).returning();
    await arena.game.db.insert(friendships).values(crowd.map(({ id }) => ({ senderId: id, receiverId: popular.id, accepted: true })));
    expect((await popular.call('POST', '/friends', { username: hopeful.username })).body.error.code).toBe('too_many_friends');
    expect((await hopeful.call('POST', '/friends', { username: popular.username })).body.error.code).toBe('their_list_is_full');
  });
});

it('tidies old duels and invites, but keeps ranked ones while they matter', async () => {
  const [a, b, c, d] = [await arena.enter(), await arena.enter(), await arena.enter(), await arena.enter()];
  const friendly = await arena.meet(a, b);
  const ranked = await arena.meet(c, d, 'ranked');
  await a.call('POST', `/duels/${friendly.id}/forfeit`);
  await c.call('POST', `/duels/${ranked.id}/forfeit`);
  await a.call('POST', '/duels/invite', { creatureIds: a.team, friendshipId: null });
  const { db } = arena.game;
  const kept = async () => {
    const ids = (await db.select({ id: duels.id }).from(duels)).map(({ id }) => id);
    return [ids.includes(friendly.id), ids.includes(ranked.id), (await db.select().from(duelInvites).where(eq(duelInvites.hostId, a.id))).length];
  };
  await tidy(db);
  expect(await kept()).toEqual([true, true, 1]);
  await tidy(db, new Date(Date.now() + 2 * 3_600_000));
  expect(await kept()).toEqual([false, true, 0]);
  await tidy(db, new Date(Date.now() + 50 * 3_600_000));
  expect(await kept()).toEqual([false, false, 0]);
});
