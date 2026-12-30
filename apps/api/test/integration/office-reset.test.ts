import { eq, getTableColumns, getTableName, isTable, sql } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as schema from '../../src/db/schema.js';
import { IDENTITY, PROGRESS } from '../../src/modules/admin/backups.js';
import { startGame, type Game } from './harness.js';
import { deed, joinOffice, type Officer } from './office-kit.js';

type Player = Awaited<ReturnType<Game['join']>>;
let game: Game;
let owner: Officer;
beforeAll(async () => { game = await startGame(); owner = await joinOffice(game); });
afterAll(() => game.close());

const reset = (player: Player, confirm = player.username) => owner.call('post', `/players/${player.id}/reset`, deed({ confirm }));
const everything = async (player: Player) => {
  const kept: Record<string, unknown> = {};
  for (const table of PROGRESS) kept[getTableName(table)] = (await game.db.execute(sql`select to_jsonb(t) as row from ${table} t where t.player_id = ${player.id} order by to_jsonb(t)::text`)).rows;
  const [row] = await game.db.select().from(schema.players).where(eq(schema.players.id, player.id));
  return { ...kept, player: Object.fromEntries(Object.entries(row!).filter(([key]) => !(IDENTITY as readonly string[]).includes(key))) };
};
async function played() {
  const player = await game.join();
  const mate = await game.give(player.id, 'Buoyant', { level: 21, affinity: 40 });
  const third = await game.give(player.id, 'TBoy');
  // The mill wants three to stay at home
  for (const name of ['Nyaminyut', 'Floeling']) await game.give(player.id, name);
  await owner.call('post', `/players/${player.id}/resources`, deed({ changes: { dust: 900 } }));
  await owner.call('post', `/players/${player.id}/experience`, deed({ level: 15, exp: 7 }));
  await owner.call('post', `/players/${player.id}/unlocks`, deed({ unlock: { kind: 'island', id: 'drybell', to: 'finished' } }));
  await owner.call('post', `/players/${player.id}/unlocks`, deed({ unlock: { kind: 'sleeper', id: (await owner.call('get', `/players/${player.id}`)).body.sleepers[0].id, depth: 1 } }));
  await player.call('get', '/journal');
  const answers = [
    await player.call('put', '/roster/saved-lineups/1', { name: 'Three', creatureIds: [player.starterId, mate.id, third.id] }),
    await player.call('put', '/player/loadout', { creatureIds: [player.starterId, third.id] }),
    await player.call('post', `/roster/${mate.id}/care`, { act: 'pet' }),
    await player.call('post', '/adventure/expeditions', { islandId: 'drybell', campId: null, creatureIds: [mate.id] }),
    await player.call('post', '/mill/shifts', { creatureId: third.id, program: 'wheel', hours: 4 }),
  ];
  expect(answers.map(({ status, body }) => (status < 300 ? 'fine' : body.error))).toEqual(answers.map(() => 'fine'));
  return player;
}

describe('every table that belongs to a player', () => {
  // A new table has to be put on one of the two lists
  const STAYS = [schema.sessions, schema.recoveryCodes, schema.auditLog, schema.playerBackups, schema.duelSeats];
  it('is either progress that a reset clears, or stays on purpose', () => {
    const tables = Object.values(schema).filter((each) => isTable(each)) as PgTable[];
    const ofPlayers = tables.filter((table) => Object.values(getTableColumns(table)).some(({ name }) => name === 'player_id')).map(getTableName);
    expect(ofPlayers.sort()).toEqual([...PROGRESS, ...STAYS].map(getTableName).sort());
  });
});

describe('a reset', () => {
  it('needs the name, typed by hand', async () => {
    const player = await played();
    const before = await everything(player);
    expect((await reset(player, 'reset')).body.error.code).toBe('not_confirmed');
    expect(await everything(player)).toEqual(before);
  });
  it('starts the game over, for the same person', async () => {
    const player = await played();
    const fresh = await game.join(false, true);
    const answer = await reset(player);
    expect(answer.status).toBe(200);
    expect(answer.body.changes).toEqual([{ what: 'Level', before: 15, after: 1 }, { what: 'Familiars', before: 5, after: 0 }]);
    const [mine, theirs] = await Promise.all([player, fresh].map(async (each) => (await each.call('get', '/player')).body));
    expect({ ...mine, id: '', username: '', createdAt: '' }).toEqual({ ...theirs, id: '', username: '', createdAt: '' });
    expect(await game.db.select().from(schema.creatures).where(eq(schema.creatures.playerId, player.id))).toEqual([]);
    expect((await player.call('get', '/guide')).body).toEqual((await fresh.call('get', '/guide')).body);
  });
  it('can be undone completely, and that can be undone too', async () => {
    const player = await played();
    const before = await everything(player);
    await reset(player);
    const list = async () => (await owner.call('get', `/players/${player.id}/backups`)).body;
    const [backup] = await list();
    expect(backup).toMatchObject({ level: 15, familiars: 5, admin: owner.name });
    const restore = (id: string, confirm = player.username) => owner.call('post', `/players/${player.id}/backups/${id}/restore`, deed({ confirm }));
    expect((await restore(backup.id, 'no')).body.error.code).toBe('not_confirmed');
    expect((await restore(backup.id)).status).toBe(200);
    expect(await everything(player)).toEqual(before);
    expect((await player.call('get', '/roster')).body.total).toBe(5);
    expect((await player.call('get', '/adventure')).body.expedition).toBeTruthy();
    expect((await list()).map(({ level }: { level: number }) => level)).toEqual([1, 15]);
    // New lines get numbers of their own
    expect((await owner.call('post', `/players/${player.id}/resources`, deed({ changes: { dust: 1 } }))).status).toBe(200);
  });
  it('of one player leaves the others alone', async () => {
    const [player, other] = [await played(), await played()];
    const before = await everything(other);
    await reset(player);
    expect(await everything(other)).toEqual(before);
    const [backup] = (await owner.call('get', `/players/${player.id}/backups`)).body;
    expect((await owner.call('post', `/players/${other.id}/backups/${backup.id}/restore`, deed({ confirm: other.username }))).status).toBe(404);
  });
  it('keeps the last ten copies', async () => {
    const player = await game.join();
    for (let i = 0; i < 12; i++) await reset(player);
    expect((await owner.call('get', `/players/${player.id}/backups`)).body).toHaveLength(10);
  });
});
