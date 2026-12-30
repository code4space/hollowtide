import { randomUUID } from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import request from 'supertest';
import type { LiveEvent } from '@hollowtide/contracts';
import type { FamiliarLine, PlayerSheet } from '@hollowtide/contracts/admin';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { speciesNamed } from '../../src/content/species.js';
import { auditLog, creatures, players } from '../../src/db/schema.js';
import { startGame, type Game } from './harness.js';
import { deed, joinOffice, type Officer } from './office-kit.js';

type Player = Awaited<ReturnType<Game['join']>>;
let game: Game;
let owner: Officer;
beforeAll(async () => { game = await startGame(); owner = await joinOffice(game); });
afterAll(() => game.close());

const change = (player: Player, path: string, body: object = {}) => owner.call('post', `/players/${player.id}/${path}`, deed(body));
const sheet = async (player: Player): Promise<PlayerSheet> => (await owner.call('get', `/players/${player.id}`)).body;
const lastLine = async (player: Player) => (await owner.call('get', `/audit?player=${player.id}`)).body.rows[0];
const balances = async (player: Player) => (await player.call('get', '/player')).body.balances;
const owned = (player: Player, name: string) => game.db.select().from(creatures).where(and(eq(creatures.playerId, player.id), eq(creatures.speciesId, speciesNamed(name).id), isNull(creatures.exiledAt)));
const SHAPE = { level: 60, star: 3, ranks: { role: 4, element: 2, signature: 5 }, affinity: 0 };

function listen(player: Player) {
  const news: LiveEvent[] = [];
  let ended = false;
  const close = game.live.hub.connect(player.id, { send: (event) => void news.push(event), end: () => { ended = true; close(); } });
  return { news, close, hasEnded: () => ended };
}

describe('finding a player', () => {
  it('by any part of the name or the start of the number', async () => {
    const player = await game.join();
    const find = async (search: string) => (await owner.call('get', `/players?search=${encodeURIComponent(search)}`)).body;
    for (const search of [player.username.slice(1), player.username.toUpperCase(), player.id, player.id.slice(0, 13)]) {
      expect((await find(search)).rows.map(({ id }: { id: string }) => id)).toEqual([player.id]);
    }
    for (const search of ['%', '_', 'no such one', "' or 1=1 --"]) expect((await find(search)).total).toBe(0);
  });
  it('by status, and sorted any way', async () => {
    const [here, away] = [await game.join(), await game.join()];
    const line = listen(here);
    await change(away, 'status', { status: 'suspended', until: null, note: '', confirm: away.username });
    const ids = async (query: string) => (await owner.call('get', `/players?${query}`)).body.rows.map(({ id }: { id: string }) => id);
    expect(await ids('status=online')).toEqual([here.id]);
    expect(await ids('status=suspended')).toEqual([away.id]);
    expect(await ids('status=active')).not.toContain(away.id);
    line.close();
    for (const sort of ['seen', 'joined', 'level', 'name', 'familiars']) for (const way of ['up', 'down']) expect((await owner.call('get', `/players?sort=${sort}&way=${way}`)).status).toBe(200);
    expect((await owner.call('get', '/players?sort=passwordHash')).status).toBe(400);
  });
  it('says the same in the list as in the file of the player', async () => {
    const player = await game.join();
    await change(player, 'familiars', { speciesId: speciesNamed('Buoyant').id, count: 3, as: 'separate' });
    await change(player, 'resources', { changes: { dust: 70, shard: 9 } });
    await change(player, 'unlocks', { unlock: { kind: 'island', id: 'drybell', to: 'finished' } });
    const [line] = (await owner.call('get', `/players?search=${player.id}`)).body.rows;
    const { familiars, balances: { dust, shard: shards } } = await sheet(player);
    expect(line).toMatchObject({ familiars, dust, shards, island: 'Lanternmire' });
    expect(familiars).toBe(4);
    expect((await owner.call('get', '/overview')).body.newest.find(({ id }: { id: string }) => id === player.id)).toEqual(line);
  });
  it('shows what the game knows, and none of its secrets', async () => {
    const player = await game.join();
    const view = await sheet(player);
    expect(view).toMatchObject({ username: player.username, status: 'active', level: 1, familiars: 1, balances: await balances(player), recovery: { left: 6, of: 6, saved: false, officeCodeUntil: null } });
    expect(view.islands).toHaveLength(5);
    expect(JSON.stringify([view, (await owner.call('get', '/players')).body, (await owner.call('get', '/overview')).body])).not.toMatch(/argon2|passwordHash|tokenHash|codeHash/);
    expect((await owner.call('get', `/players/${randomUUID()}`)).status).toBe(404);
  });
});

describe('the purse', () => {
  it('changes in the game at once, and the player is told', async () => {
    const player = await game.join();
    const before = await balances(player);
    const { news, close } = listen(player);
    const response = await change(player, 'resources', { changes: { dust: 500, shard: 20, pearl: -before.pearl } });
    expect(response.status).toBe(200);
    expect(await balances(player)).toEqual({ ...before, dust: before.dust + 500, shard: before.shard + 20, pearl: 0 });
    expect(news.filter(({ t }) => t === 'office')).toEqual([{ t: 'office', text: expect.stringContaining('500'), next: 'stay' }]);
    expect(await lastLine(player)).toMatchObject({
      action: 'resources', admin: owner.name, reason: 'Because a test says so', player: { id: player.id, name: player.username },
      changes: expect.arrayContaining([{ what: expect.any(String), before: before.dust, after: before.dust + 500 }]),
    });
    expect((await owner.call('get', `/players/${player.id}/ledger?resource=dust`)).body.rows[0]).toMatchObject({ delta: 500, source: 'office' });
    close();
  });
  it('never falls below nothing', async () => {
    const player = await game.join();
    const before = await balances(player);
    expect((await change(player, 'resources', { changes: { shard: 5, dust: -(before.dust + 1) } })).body.error.code).toBe('not_enough');
    expect(await balances(player)).toEqual(before);
    expect((await owner.call('get', `/audit?player=${player.id}`)).body.total).toBe(0);
  });
  it('changes once, however often the button sends it', async () => {
    const player = await game.join();
    const before = await balances(player);
    const body = deed({ changes: { dust: 100 } });
    const all = await Promise.all(Array.from({ length: 5 }, () => owner.call('post', `/players/${player.id}/resources`, body)));
    expect(all.map(({ status }) => status).sort()).toEqual([200, 409, 409, 409, 409]);
    expect((await balances(player)).dust).toBe(before.dust + 100);
  });
  it.each([[{}], [{ changes: { gold: 5 } }], [{ changes: { dust: 1.5 } }], [{ changes: { dust: 99_999_999 } }], [{ changes: { dust: 5 }, reason: '' }], [{ changes: { dust: 5 }, requestId: 'one' }]])('refuses %j', async (body) => {
    expect((await change(await game.join(false), 'resources', body)).status).toBe(400);
  });
  it('sets level and experience together', async () => {
    const player = await game.join();
    expect((await change(player, 'experience', { level: 12, exp: 3 })).status).toBe(200);
    expect((await player.call('get', '/player')).body).toMatchObject({ trainerLevel: 12, trainerExp: 3 });
    expect((await change(player, 'experience', { level: 12, exp: 9_999_999 })).body.error.code).toBe('too_much_exp');
    expect((await change(player, 'experience', { level: 12, exp: 3 })).body.error.code).toBe('nothing_changed');
  });
});

describe('Familiars', () => {
  it('arrive in the collection, and a duplicate follows the rules of the game', async () => {
    const player = await game.join();
    const { id } = speciesNamed('Nyaminyut');
    expect((await change(player, 'familiars', { speciesId: id, count: 1, as: 'duplicate' })).status).toBe(200);
    const roster = async () => (await player.call('get', '/roster')).body.creatures as { species: { id: number }; star: number }[];
    expect((await roster()).filter(({ species }) => species.id === id)).toHaveLength(1);
    await change(player, 'familiars', { speciesId: id, count: 2, as: 'duplicate' });
    const again = (await roster()).filter(({ species }) => species.id === id);
    expect(again).toHaveLength(1);
    expect(again[0]!.star).toBeGreaterThan(1);
  });
  it('wait until the player has chosen a first partner', async () => {
    const player = await game.join(false, true);
    expect((await change(player, 'familiars', { speciesId: speciesNamed('Buoyant').id, count: 1, as: 'separate' })).body.error.code).toBe('no_partner');
    expect(await owned(player, 'Buoyant')).toEqual([]);
  });
  it('arrive as others of their kind, already grown', async () => {
    const player = await game.join();
    expect((await change(player, 'familiars', { speciesId: speciesNamed('Buoyant').id, count: 2, as: 'separate', shape: SHAPE })).status).toBe(200);
    const rows = await owned(player, 'Buoyant');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ level: 60, star: 3, roleSkillRank: 4, elementSkillRank: 2, signatureSkillRank: 5 });
  });
  it('are refused when nobody may own them, or when they are out of bounds', async () => {
    const player = await game.join();
    const give = async (body: object) => (await change(player, 'familiars', { count: 1, as: 'separate', ...body })).body.error.code;
    expect(await give({ speciesId: 999_999 })).toBe('unknown_species');
    expect(await give({ speciesId: speciesNamed('Buoyant').id, shape: { ...SHAPE, star: 1 } })).toBe('level_cap');
    expect(await give({ speciesId: speciesNamed('Buoyant').id, count: 500 })).toBe('invalid_input');
    expect(await give({ speciesId: speciesNamed('Buoyant').id, as: 'duplicate', shape: SHAPE })).toBe('invalid_input');
  });
  it('change in every way, but only within their own family', async () => {
    const player = await game.join();
    const buoy = await game.give(player.id, 'TBoy');
    const edit = (body: object) => owner.call('put', `/players/${player.id}/familiars/${buoy.id}`, deed({ ...SHAPE, ...body }));
    expect((await edit({ speciesId: speciesNamed('Buoyant').id })).status).toBe(200);
    const [row] = await owned(player, 'Buoyant');
    expect(row).toMatchObject({ id: buoy.id, level: 60, star: 3, signatureSkillRank: 5 });
    expect((await lastLine(player)).changes).toContainEqual({ what: 'Form', before: 'TBoy', after: 'Buoyant' });
    expect((await edit({ speciesId: speciesNamed('Nyaminyut').id })).body.error.code).toBe('other_family');
    expect((await edit({ speciesId: speciesNamed('Buoyant').id })).body.error.code).toBe('nothing_changed');
  });
  it('leave the team and the collection when taken, and come back as they were', async () => {
    const player = await game.join();
    const extra = await game.give(player.id, 'Buoyant', { level: 9 });
    await game.db.update(players).set({ loadout: [player.starterId, extra.id] }).where(eq(players.id, player.id));
    const path = `familiars/${extra.id}`;
    expect((await change(player, `${path}/remove`)).status).toBe(200);
    expect((await player.call('get', '/roster')).body.creatures.map(({ id }: { id: string }) => id)).toEqual([player.starterId]);
    expect((await sheet(player)).team.map(({ id }) => id)).toEqual([player.starterId]);
    const { body: gone } = await owner.call('get', `/players/${player.id}/familiars?removed=true`);
    expect(gone.rows.map(({ id }: FamiliarLine) => id)).toEqual([extra.id]);
    expect((await change(player, `${path}/remove`)).body.error.code).toBe('already_gone');
    expect((await change(player, `familiars/${player.starterId}/remove`)).body.error.code).toBe('last_one');
    expect((await change(player, `${path}/return`)).status).toBe(200);
    expect((await owned(player, 'Buoyant'))[0]).toMatchObject({ id: extra.id, level: 9 });
  });
  it('are not taken out of a fight', async () => {
    const player = await game.join();
    await game.give(player.id, 'Buoyant');
    expect((await player.call('post', '/adventure/expeditions', { islandId: 'drybell', campId: null, creatureIds: [player.starterId] })).status).toBeLessThan(300);
    const response = await change(player, `familiars/${player.starterId}/remove`);
    expect([response.status, response.body.error.code]).toEqual([422, 'busy']);
    expect((await sheet(player)).busy.expedition).toBe('Drybell Cay');
  });
  it('of one player are out of reach through another', async () => {
    const [one, other] = [await game.join(), await game.join()];
    expect((await change(one, `familiars/${other.starterId}/remove`)).status).toBe(404);
  });
});

describe('unlocking', () => {
  const unlock = (player: Player, body: object) => change(player, 'unlocks', { unlock: body });
  it('moves the guide, and the doors open in the game', async () => {
    const player = await game.join(false, true);
    expect((await player.call('get', '/tower')).status).toBe(403);
    const { guide } = await sheet(player);
    expect((await unlock(player, { kind: 'guide', step: guide.of })).status).toBe(200);
    expect((await sheet(player)).guide.step).toBe(guide.of);
    expect((await player.call('get', '/guide')).body.journey.step).toBeNull();
    expect((await player.call('get', '/tower')).status).toBe(200);
  });
  it('opens one place ahead of its time, and gives it back', async () => {
    const player = await game.join(false, true);
    const open = async () => (await sheet(player)).features.find(({ id }) => id === 'tower')!;
    expect(await open()).toMatchObject({ open: false, granted: false });
    expect((await player.call('get', '/tower')).status).toBe(403);
    await unlock(player, { kind: 'feature', id: 'tower', open: true });
    expect(await open()).toMatchObject({ open: true, granted: true });
    expect((await player.call('get', '/tower')).status).toBe(200);
    await unlock(player, { kind: 'feature', id: 'tower', open: false });
    expect((await player.call('get', '/tower')).status).toBe(403);
  });
  it('finishes an island, so the next one opens, and closes it again', async () => {
    const player = await game.join();
    const islands = async () => (await player.call('get', '/adventure')).body.islands as { id: string; unlocked: boolean }[];
    const [first, second] = await islands();
    expect(second!.unlocked).toBe(false);
    expect((await unlock(player, { kind: 'island', id: first!.id, to: 'finished' })).status).toBe(200);
    expect((await islands())[1]!.unlocked).toBe(true);
    expect((await unlock(player, { kind: 'island', id: first!.id, to: 'untouched' })).status).toBe(200);
    expect((await islands())[1]!.unlocked).toBe(false);
  });
  it('sets camps, Sleepers, the Spire and the mill', async () => {
    const player = await game.join();
    const { islands, sleepers } = await sheet(player);
    const camp = islands[0]!.camps[0]!;
    for (const body of [{ kind: 'camp', id: islands[0]!.id, camp: camp.id }, { kind: 'sleeper', id: sleepers[0]!.id, depth: 2 }, { kind: 'spire', floor: 30 }, { kind: 'mill', level: 4 }]) expect((await unlock(player, body)).status).toBe(200);
    const after = await sheet(player);
    expect(after).toMatchObject({ towerBest: 30, millLevel: 4 });
    expect([after.islands[0]!.camps[0]!.reached, after.sleepers[0]!.depth]).toEqual([true, 2]);
  });
  it.each([[{ kind: 'mill', level: 99 }], [{ kind: 'feature', id: 'cheats', open: true }], [{ kind: 'everything' }], [{ kind: 'sleeper', id: 'nobody', depth: 1 }]])('refuses %j', async (body) => {
    expect((await unlock(await game.join(false), body)).status).toBe(400);
  });
});

describe('an account', () => {
  const signIn = (player: Player, password = 'long-enough-1') => request(game.app).post('/api/auth/login').set('x-requested-with', 'game').send({ username: player.username, password });
  const status = (player: Player, body: object) => change(player, 'status', { until: null, note: '', confirm: player.username, ...body });
  it('is banned only with the name typed, and then ends everywhere', async () => {
    const player = await game.join();
    expect((await status(player, { status: 'banned', confirm: 'somebody' })).body.error.code).toBe('not_confirmed');
    expect((await player.call('get', '/player')).status).toBe(200);
    const line = listen(player);
    expect((await status(player, { status: 'banned', note: 'Unkind to friends.' })).status).toBe(200);
    expect(line.news).toContainEqual({ t: 'office', text: 'This account is closed. Unkind to friends.', next: 'leave' });
    expect(line.hasEnded()).toBe(true);
    expect((await player.call('get', '/player')).status).toBe(401);
    expect((await signIn(player)).body.error).toEqual({ code: 'account_blocked', message: 'This account is closed. Unkind to friends.' });
    expect((await sheet(player))).toMatchObject({ status: 'banned', statusNote: 'Unkind to friends.', sessions: 0 });
    expect((await status(player, { status: 'active', confirm: '' })).status).toBe(200);
    expect((await signIn(player)).status).toBe(200);
  });
  it('is suspended until a day that is still to come', async () => {
    const player = await game.join();
    expect((await status(player, { status: 'suspended', until: '2020-01-01T00:00:00Z' })).body.error.code).toBe('in_the_past');
    const until = new Date(Date.now() + 86_400_000).toISOString();
    expect((await status(player, { status: 'suspended', until })).status).toBe(200);
    expect((await sheet(player)).statusUntil).toBe(until);
    expect((await signIn(player)).status).toBe(403);
  });
  it('is given back with a code from the office, which nobody can read later', async () => {
    const player = await game.join();
    const codesOf = async (who: Player) => (await who.call('post', '/account/codes', { password: 'long-enough-1' })).body.codes as string[];
    const stolen = await codesOf(player);
    const { body } = await change(player, 'recovery');
    expect(body.code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect((await player.call('get', '/player')).status).toBe(200);
    expect((await sheet(player)).recovery.officeCodeUntil).toBe(body.until);
    expect(JSON.stringify([await game.db.select().from(auditLog), await sheet(player)])).not.toContain(body.code);
    const recover = (code = body.code) => request(game.app).post('/api/auth/recover').set('x-requested-with', 'game').send({ username: player.username, code, password: 'a newer harbour 9' });
    const back = await recover();
    expect([back.status, back.body.recoveryCodes.length]).toEqual([200, 6]);
    expect((await player.call('get', '/player')).status).toBe(401);
    expect([(await signIn(player)).status, (await signIn(player, 'a newer harbour 9')).status]).toEqual([401, 200]);
    expect((await recover()).status).toBe(401);
    // Whoever took the old codes is left with nothing
    expect((await recover(stolen[0])).status).toBe(401);
    expect((await sheet(player)).recovery).toMatchObject({ left: 6, saved: false, officeCodeUntil: null });
    expect((await recover(back.body.recoveryCodes[0])).body.recoveryCodes).toBeUndefined();
  });
  it('makes a code from the office worthless once the player changed the password alone', async () => {
    const player = await game.join();
    const { body } = await change(player, 'recovery');
    expect((await player.call('post', '/account/password', { current: 'long-enough-1', password: 'a newer harbour 9' })).status).toBe(200);
    expect((await sheet(player)).recovery.officeCodeUntil).toBeNull();
    expect((await request(game.app).post('/api/auth/recover').set('x-requested-with', 'game').send({ username: player.username, code: body.code, password: 'another harbour 9' })).status).toBe(401);
  });
  it('is signed out everywhere without a block', async () => {
    const player = await game.join();
    expect((await change(player, 'sign-out')).status).toBe(200);
    expect((await player.call('get', '/player')).status).toBe(401);
    expect((await signIn(player)).status).toBe(200);
  });
});
