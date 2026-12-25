import { randomUUID } from 'node:crypto';
import { and, eq, like } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BattleStep, Balances, LeaderboardView, TowerStep, TowerView } from '@hollowtide/contracts';
import { speciesNamed } from '../../src/content/species.js';
import { firstClear, MILESTONES, REST_AFTER_FLOOR, seasonClear, SKIPPED_FLOOR_ROUNDS, startKit, startPicks } from '../../src/content/tower.js';
import { battles, counters, creatures, ledger, players, towerRecords, towerRuns } from '../../src/db/schema.js';
import { grantReward } from '../../src/economy/ledger.js';
import { seenKey } from '../../src/modules/journal/counters.js';
import { isClimbing } from '../../src/modules/tower/run.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

type Player = Awaited<ReturnType<Game['join']>>;
const LAST_WEEK = 'week:2020-01-06';
const look = async (p: Player): Promise<TowerView> => (await p.call('get', '/tower')).body;
const board = async (p: Player): Promise<LeaderboardView> => (await p.call('get', '/tower/leaderboard')).body;
const balancesOf = async (p: Player): Promise<Balances> => (await p.call('get', '/player')).body.balances;
const codeOf = async (sent: ReturnType<Player['call']>) => (await sent).body.error.code;
const setBest = (p: Player, towerBest: number) => game.db.update(players).set({ towerBest }).where(eq(players.id, p.id));
const setRun = (id: string, values: Partial<typeof towerRuns.$inferInsert>) => game.db.update(towerRuns).set(values).where(eq(towerRuns.id, id));
const paidFor = (p: Player, key: string) => game.db.select().from(ledger).where(and(eq(ledger.playerId, p.id), eq(ledger.key, key)));

async function enter(floor = 1, best = floor - 1) {
  const p = await game.join();
  if (best) await setBest(p, best);
  const ally = await game.give(p.id, 'Borealynx', { level: 20 });
  const team = [p.starterId, ally.id];
  const response = await p.call('post', '/tower/runs', { creatureIds: team, floor });
  expect(response.status).toBe(201);
  const step: TowerStep = response.body;
  const run = step.tower.run!;
  const path = `/tower/runs/${run.id}`;
  const climb = () => p.call('post', `${path}/climb`);
  const choose = (boonId: string) => p.call('post', `${path}/boon`, { boonId });
  const leave = () => p.call('post', `${path}/leave`);
  return { p, ally, team, run, step, path, climb, choose, leave };
}
type Climb = Awaited<ReturnType<typeof enter>>;

async function beat({ p, climb }: Pick<Climb, 'p' | 'climb'>, hp?: number): Promise<BattleStep> {
  const step: TowerStep = (await climb()).body;
  await game.rig(step.battle!.battle.id, (u) => {
    if (u.side === 1) Object.assign(u, { hp: 1, maxHp: 1, barrier: 0, atk: 1, def: 1 });
    else if (hp) u.hp = Math.round(u.maxHp * hp);
  });
  return game.playOut(p, step.battle!.battle);
}
async function atFloor(floor: number) {
  const entered = await enter();
  await setRun(entered.run.id, { floor });
  await setBest(entered.p, floor - 1);
  return entered;
}
async function pickAll({ p, choose }: Climb) {
  let taken = 0;
  for (let { run } = await look(p); run!.offers.length; { run } = await look(p)) {
    await choose(run!.offers[0]!.id);
    taken += 1;
  }
  return taken;
}

describe('entering the Spire', () => {
  it('starts at the bottom with a rested team and shows the first floor', async () => {
    const { step } = await enter();
    expect(step).toMatchObject({ battle: null, tower: { best: 0, seasonBest: 0, checkpoints: [1] } });
    expect(step.tower.run).toMatchObject({ floor: 1, rounds: 0, inBattle: false, boons: [], offers: [], next: { floor: 1, kind: 'normal', level: 5, foes: { count: 3 }, bossRule: null } });
    expect(step.tower.run!.next.firstReward).toEqual(firstClear(1, 'normal'));
    expect(step.tower.run!.team.every(({ health, items }) => health === 100 && items.length === 2)).toBe(true);
    expect(step.tower.milestones.every(({ reached }) => !reached)).toBe(true);
  });
  it('allows one climb, with your own creatures', async () => {
    const { p, team, path } = await enter();
    const other = await game.join();
    expect(await codeOf(p.call('post', '/tower/runs', { creatureIds: team, floor: 1 }))).toBe('run_active');
    expect((await other.call('post', '/tower/runs', { creatureIds: team, floor: 1 })).status).toBe(404);
    for (const action of ['climb', 'leave']) expect((await other.call('post', `${path}/${action}`)).status).toBe(404);
    expect((await other.call('post', `${path}/boon`, { boonId: 'lungs' })).status).toBe(404);
  });
  it('starts one climb when asked many times at once', async () => {
    const p = await game.join();
    const all = await Promise.all(Array.from({ length: 5 }, () => p.call('post', '/tower/runs', { creatureIds: [p.starterId], floor: 1 })));
    expect(all.map(({ status }) => status).sort()).toEqual([201, 409, 409, 409, 409]);
  });
});

describe('a floor', () => {
  it('opens one battle when asked many times, and holds the player until it is settled', async () => {
    const { p, climb, leave } = await enter();
    const all = await Promise.all(Array.from({ length: 5 }, () => climb()));
    expect(all.map(({ status }) => status).sort()).toEqual([200, 409, 409, 409, 409]);
    const step: TowerStep = all.find(({ status }) => status === 200)!.body;
    expect(step.battle!.battle).toMatchObject({ mode: 'tower', boss: null });
    expect(step.tower.run!.inBattle).toBe(true);
    expect(await codeOf(leave())).toBe('battle_active');
    expect(await codeOf(p.call('post', '/battles', { mode: 'normal', creatureIds: [p.starterId] }))).toBe('battle_active');
  });
  it('carries health and used items on, and offers three boons', async () => {
    const entered = await enter();
    const { p, ally, climb } = entered;
    const step: TowerStep = (await climb()).body;
    await game.rig(step.battle!.battle.id, (u) => { if (u.id === 'a1') u.items = u.items.slice(1); });
    await game.rig(step.battle!.battle.id, (u) => { if (u.side === 1) Object.assign(u, { hp: 1, maxHp: 1, barrier: 0, atk: 1, def: 1 }); else u.hp = Math.round(u.maxHp * 0.5); });
    const end = await game.playOut(p, step.battle!.battle);
    const run = (await look(p)).run!;
    expect(run).toMatchObject({ floor: 2, rounds: end.battle.round, inBattle: false });
    expect(run.offers).toHaveLength(3);
    const hurt = run.team.find(({ creatureId }) => creatureId === ally.id)!;
    const { hp, maxHp } = end.battle.units.find(({ id }) => id === 'a1')!;
    expect(Math.abs(hurt.health - 100 * (hp / maxHp + REST_AFTER_FLOOR))).toBeLessThanOrEqual(1);
    expect(hurt.health).toBeLessThan(100);
    expect(hurt.items).toHaveLength(1);

    await setRun(run.id, { offers: ['whetstone', 'lungs', 'coat'] });
    await entered.choose('whetstone');
    const next: TowerStep = (await climb()).body;
    const opened = next.battle!.opening!.units.find(({ id }) => id === 'a1')!;
    expect(opened.hp / opened.maxHp).toBeCloseTo(hurt.health / 100, 1);
    expect(opened.items).toHaveLength(1);
  });
  it('leaves a fainted member behind until something wakes it', async () => {
    const entered = await enter();
    const { p, climb, choose, run } = entered;
    const step: TowerStep = (await climb()).body;
    await game.rig(step.battle!.battle.id, (u) => {
      if (u.creatureId === p.starterId) Object.assign(u, { hp: 0, fainted: true });
      if (u.side === 1) Object.assign(u, { hp: 1, maxHp: 1, atk: 1, def: 1 });
    });
    await game.playOut(p, step.battle!.battle);
    await setRun(run.id, { offers: ['lungs', 'keel', 'coat'] });
    await choose('lungs');
    const second: TowerStep = (await climb()).body;
    expect(second.battle!.battle.units.filter(({ side }) => side === 0)).toHaveLength(1);
    await game.rig(second.battle!.battle.id, (u) => { if (u.side === 1) Object.assign(u, { hp: 1, maxHp: 1, atk: 1, def: 1 }); });
    await game.playOut(p, second.battle!.battle);
    await setRun(run.id, { offers: ['salts', 'keel', 'coat'] });
    const woken: TowerStep = (await choose('salts')).body;
    expect(woken.tower.run!.team.find(({ creatureId }) => creatureId === p.starterId)!.health).toBe(50);
  });
  it('restores the whole team after a boss, with a word from Moth', async () => {
    const entered = await atFloor(10);
    expect((await look(entered.p)).run!.next).toMatchObject({ kind: 'boss', bossRule: { name: expect.any(String) } });
    const end = await beat(entered, 0.4);
    expect(end.battle.boss).not.toBeNull();
    const [milestone] = MILESTONES;
    expect(end.battle.rewards!.story[0]).toEqual(milestone!.story);
    expect(end.battle.rewards!.story[1]).toMatchObject({ portrait: 'moth' });
    expect(end.battle.rewards!.balances).toMatchObject({ moon: 1, draw: milestone!.reward.draw! + firstClear(10, 'boss').draw! + seasonClear('boss').draw! });
    const { run, milestones } = await look(entered.p);
    expect(run!.team.every(({ health, items }) => health === 100 && items.length === 2)).toBe(true);
    expect(milestones[0]!.reached).toBe(true);
  });
  it('ends the climb on a loss, by fight or forfeit, and keeps what was earned', async () => {
    for (const forfeit of [true, false]) {
      const entered = await enter();
      const { p, team, choose, climb } = entered;
      await beat(entered);
      await choose((await look(p)).run!.offers[0]!.id);
      const earned = await balancesOf(p);
      const step: TowerStep = (await climb()).body;
      const { id } = step.battle!.battle;
      if (forfeit) await p.call('post', `/battles/${id}/forfeit`);
      else { await game.rig(id, (u) => { if (u.side === 0) Object.assign(u, { hp: 1, atk: 1 }); else u.atk = 9999; }); await game.playOut(p, step.battle!.battle); }
      expect(await look(p)).toMatchObject({ run: null, best: 1, seasonBest: 1 });
      expect((await balancesOf(p)).draw).toBe(earned.draw);
      expect(await codeOf(climb())).toBe('run_over');
      expect((await p.call('post', '/tower/runs', { creatureIds: team, floor: 1 })).status).toBe(201);
    }
  });
});

describe('a real climb', () => {
  it('goes from the gate past the first boss without help', async () => {
    const p = await game.join();
    const team = await Promise.all(['Maelshield', 'Borealynx', 'Hedgerow'].map((species) => game.give(p.id, species, { level: 110, star: 4 })));
    const step: TowerStep = (await p.call('post', '/tower/runs', { creatureIds: team.map(({ id }) => id), floor: 1 })).body;
    const path = `/tower/runs/${step.tower.run!.id}`;
    let rounds = 0;
    for (let floor = 1; floor <= 10; floor++) {
      const next: TowerStep = (await p.call('post', `${path}/climb`)).body;
      expect(next.tower.run!.next.floor).toBe(floor);
      rounds += (await game.playOut(p, next.battle!.battle)).battle.round;
      const { offers } = (await look(p)).run!;
      expect((await p.call('post', `${path}/boon`, { boonId: offers[floor % 3]!.id })).status).toBe(200);
    }
    expect(await look(p)).toMatchObject({ best: 10, seasonBest: 10, checkpoints: [1, 6, 11], run: { floor: 11, rounds, offers: [] } });
    expect((await board(p)).you).toMatchObject({ floor: 10, rounds, sprite: 'maelshield' });
  });
});

describe('boons', () => {
  it('are one of the three on offer, taken once, before the next floor', async () => {
    const entered = await enter();
    const { p, climb, choose } = entered;
    expect(await codeOf(choose('lungs'))).toBe('no_boon');
    await beat(entered);
    await setRun(entered.run.id, { offers: ['lungs', 'whetstone', 'coat'] });
    expect(await codeOf(climb())).toBe('boon_waiting');
    expect(await codeOf(choose('barnacle'))).toBe('no_boon');
    expect((await choose('No Railings!')).status).toBe(400);
    const all = await Promise.all(Array.from({ length: 5 }, () => choose('lungs')));
    expect(all.map(({ status }) => status).sort()).toEqual([200, 409, 409, 409, 409]);
    expect((await look(p)).run).toMatchObject({ offers: [], boons: [{ id: 'lungs', count: 1, description: 'Max HP +13%' }] });
    expect(await codeOf(choose('whetstone'))).toBe('no_boon');
    const plain = (await p.call('get', `/roster/${entered.ally.id}`)).body.stats.hp;
    const next: TowerStep = (await climb()).body;
    expect(next.battle!.battle.units.find(({ id }) => id === 'a1')!.maxHp).toBeGreaterThan(plain * 1.12);
  });
  it('are not re-rolled by looking again or by a server restart', async () => {
    const entered = await enter();
    await beat(entered);
    const before = await look(entered.p);
    for (let i = 0; i < 3; i++) expect(await look(entered.p)).toEqual(before);
    const app = game.restart();
    const login = await request(app).post('/api/auth/login').set('x-requested-with', 'game').send({ username: entered.p.username, password: 'long-enough-1' });
    const resumed = await request(app).get('/api/tower').set('authorization', `Bearer ${login.body.accessToken}`);
    expect(resumed.body).toEqual(before);
    expect(before.run!.offers).toHaveLength(3);
    const chosen = await request(app).post(`/api${entered.path}/boon`).set('authorization', `Bearer ${login.body.accessToken}`).send({ boonId: before.run!.offers[1]!.id });
    expect(chosen.status).toBe(200);
  });
});

describe('rewards', () => {
  it('pay a floor once for ever and once a week, even when the last hit is sent many times', async () => {
    const entered = await enter();
    const { p, team, climb, leave } = entered;
    const step: TowerStep = (await climb()).body;
    const { battle } = step.battle!;
    await game.rig(battle.id, (u) => { if (u.side === 1) Object.assign(u, u.id === 'b0' ? { hp: 1, barrier: 0, def: 1, anchored: false } : { hp: 0, fainted: true }); else u.atk = 9999; });
    const strike = () => p.call('post', `/battles/${battle.id}/actions`, { version: battle.version, action: { type: 'attack', target: 'b0' } });
    const all = await Promise.all(Array.from({ length: 5 }, strike));
    expect(all.filter(({ status }) => status === 200)).toHaveLength(1);
    const [first, week] = [firstClear(1, 'normal'), seasonClear('normal')];
    expect(all.find(({ status }) => status === 200)!.body.battle.rewards.balances).toEqual({ ...first, ...week, dust: first.dust! + week.dust! });
    const { season } = await look(p);
    expect(await paidFor(p, 'tower:first:1')).toHaveLength(Object.keys(first).length);
    expect(await paidFor(p, `tower:${season.id}:1`)).toHaveLength(Object.keys(week).length);
    await leave();

    const again: TowerStep = (await p.call('post', '/tower/runs', { creatureIds: team, floor: 1 })).body;
    expect(again.tower.run!.next.firstReward).toBeNull();
    const repeat = () => p.call('post', `/tower/runs/${again.tower.run!.id}/climb`);
    expect((await beat({ p, climb: repeat })).battle.rewards!.balances).toEqual({});
    const [counted] = await game.db.select().from(counters).where(and(eq(counters.playerId, p.id), eq(counters.key, 'towerFloors'), eq(counters.period, '')));
    expect(counted!.value).toBe(2);
  });
  it('pay the weekly part again in a new week', async () => {
    const { p, team } = await enter();
    await game.db.update(towerRuns).set({ status: 'ended' }).where(eq(towerRuns.playerId, p.id));
    await game.db.insert(ledger).values([
      ...Object.keys(firstClear(1, 'normal')).map((resource) => ({ playerId: p.id, resource: resource as 'draw', delta: 1, source: 'tower', key: 'tower:first:1' })),
      ...Object.keys(seasonClear('normal')).map((resource) => ({ playerId: p.id, resource: resource as 'draw', delta: 1, source: 'tower', key: `tower:${LAST_WEEK}:1` })),
    ]);
    const next: TowerStep = (await p.call('post', '/tower/runs', { creatureIds: team, floor: 1 })).body;
    const end = await beat({ p, climb: () => p.call('post', `/tower/runs/${next.tower.run!.id}/climb`) });
    expect(end.battle.rewards!.balances).toEqual(seasonClear('normal'));
  });
});

describe('checkpoints', () => {
  it('open only after their floors were passed', async () => {
    const p = await game.join();
    await setBest(p, 14);
    const start = (floor: number) => p.call('post', '/tower/runs', { creatureIds: [p.starterId], floor });
    expect((await look(p)).checkpoints).toEqual([1, 6, 11]);
    for (const floor of [2, 5, 10, 16, 101]) expect(await codeOf(start(floor))).toBe('checkpoint_not_reached');
    for (const floor of [0, -4, 1.5]) expect((await start(floor)).status).toBe(400);
    expect((await start(11)).body.tower.run).toMatchObject({ floor: 11, rounds: 10 * SKIPPED_FLOOR_ROUNDS });
  });
  it('give a kit and the same few picks to everyone, before the first fight', async () => {
    const [mine, theirs] = [await enter(21), await enter(21)];
    const offers = (view: TowerView) => view.run!.offers.map(({ id }) => id);
    expect(mine.run.boons).toHaveLength(4);
    expect(mine.run.picksLeft).toBe(startPicks(21));
    expect(offers(mine.step.tower)).toHaveLength(3);
    expect(offers(mine.step.tower)).toEqual(offers(theirs.step.tower));
    await mine.leave();
    const again: TowerStep = (await mine.p.call('post', '/tower/runs', { creatureIds: mine.team, floor: 21 })).body;
    expect(offers(again.tower)).toEqual(offers(mine.step.tower));
    expect(await codeOf(theirs.climb())).toBe('boon_waiting');
    expect(await pickAll(theirs)).toBe(startPicks(21));
    const [row] = await game.db.select().from(towerRuns).where(eq(towerRuns.id, theirs.run.id));
    expect(row!.boons).toHaveLength(startKit(21).length + startPicks(21));
    expect((await look(theirs.p)).run!.picksLeft).toBe(0);
    expect((await theirs.climb()).status).toBe(200);
  });
});

describe('a new week', () => {
  it('ends the old climb and starts clean', async () => {
    const { p, team, run, climb, choose, leave } = await enter();
    await setRun(run.id, { season: LAST_WEEK, offers: ['lungs', 'keel', 'coat'] });
    expect((await look(p)).run).toBeNull();
    expect(await isClimbing(game.db, p.id, p.starterId)).toBe(false);
    for (const attempt of [climb(), choose('lungs'), leave()]) expect(await codeOf(attempt)).toBe('run_over');
    expect((await p.call('post', '/tower/runs', { creatureIds: team, floor: 1 })).status).toBe(201);
    const rows = await game.db.select().from(towerRuns).where(eq(towerRuns.playerId, p.id));
    expect(rows.map(({ status }) => status).sort()).toEqual(['active', 'ended']);
  });
  it('lets an open battle finish, counts it for its own week, then ends', async () => {
    const { p, run, climb, leave } = await enter();
    const step: TowerStep = (await climb()).body;
    await setRun(run.id, { season: LAST_WEEK });
    expect((await look(p)).run).toMatchObject({ id: run.id, inBattle: true });
    expect(await codeOf(leave())).toBe('battle_active');
    await game.rig(step.battle!.battle.id, (u) => { if (u.side === 1) Object.assign(u, { hp: 1, maxHp: 1, atk: 1, def: 1 }); });
    await game.playOut(p, step.battle!.battle);
    expect(await look(p)).toMatchObject({ run: null, best: 1, seasonBest: 0 });
    const records = await game.db.select().from(towerRecords).where(eq(towerRecords.playerId, p.id));
    expect(records).toMatchObject([{ season: LAST_WEEK, floor: 1 }]);
    expect(await paidFor(p, `tower:${LAST_WEEK}:1`)).not.toHaveLength(0);
    expect((await board(p)).you).toBeNull();
  });
});

describe('a team that changes on the way', () => {
  it('goes on without an exiled member, and stops when nobody is left', async () => {
    const entered = await enter();
    const { p, ally, climb, choose, leave } = entered;
    await beat(entered);
    await choose((await look(p)).run!.offers[1]!.id);
    await game.db.update(creatures).set({ exiledAt: new Date() }).where(eq(creatures.id, p.starterId));
    expect((await look(p)).run!.team.map(({ creatureId }) => creatureId)).toEqual([ally.id]);
    expect((await beat(entered)).battle.units.filter(({ side }) => side === 0)).toHaveLength(1);
    expect((await board(p)).you!.sprite).toBe('borealynx');
    await choose((await look(p)).run!.offers[1]!.id);
    await game.db.update(creatures).set({ exiledAt: new Date() }).where(eq(creatures.id, ally.id));
    expect(await codeOf(climb())).toBe('no_team');
    expect((await leave()).body.tower.run).toBeNull();
  });
  it('cannot evolve on the stairs', async () => {
    const p = await game.join();
    const kid = await game.give(p.id, 'Cinderkid', { level: 20 });
    const evolve = () => p.call('post', `/roster/${kid.id}/evolve`, { targetSpeciesId: speciesNamed('Slagbuck').id });
    await game.db.transaction((tx) => grantReward(tx, p.id, { dust: 500 }, 'test', 'dust'));
    const { tower }: TowerStep = (await p.call('post', '/tower/runs', { creatureIds: [kid.id], floor: 1 })).body;
    expect(await codeOf(evolve())).toBe('on_climb');
    await p.call('post', `/tower/runs/${tower.run!.id}/leave`);
    expect((await evolve()).status).toBe(200);
  });
  it('may also be on an expedition, because each journey keeps its own health', async () => {
    const entered = await enter();
    const { p, team } = entered;
    expect((await p.call('post', '/adventure/expeditions', { islandId: 'drybell', campId: null, creatureIds: team })).status).toBe(201);
    await beat(entered, 0.5);
    expect((await p.call('get', '/adventure')).body.expedition.team.map(({ health }: { health: number }) => health)).toEqual([100, 100]);
  });
});

describe('the board', () => {
  const season = async (p: Player) => (await look(p)).season.id;
  async function record(username: string, week: string, floor: number, rounds: number, minute: number, titleId: string | null = null) {
    const [player] = await game.db.insert(players).values({ username, passwordHash: 'x', titleId }).returning();
    await game.db.insert(towerRecords).values({ playerId: player!.id, season: week, floor, rounds, speciesId: speciesNamed('Hedgerow').id, reachedAt: new Date(Date.UTC(2026, 0, 1, 0, minute)) });
  }
  it('ranks by floor, then rounds, then who was first, and finds the player far below', async () => {
    const p = await game.join();
    const week = await season(p);
    const names = ['early', 'late', 'slow', 'low'].map((name) => `${name}_${randomUUID().slice(0, 6)}`) as [string, string, string, string];
    await record(names[3], week, 899, 10, 0);
    await record(names[2], week, 900, 401, 0);
    await record(names[1], week, 900, 400, 9);
    await record(names[0], week, 900, 400, 1, 'kind-to-bells');
    await record(`old_${randomUUID().slice(0, 6)}`, LAST_WEEK, 999, 1, 0);
    expect(await board(p)).toMatchObject({ you: null });
    const { entries } = await board(p);
    expect(entries.slice(0, 4).map(({ username }) => username)).toEqual(names);
    expect(entries[0]).toEqual({ rank: 1, username: names[0], title: 'Kind to Bells', floor: 900, rounds: 400, sprite: null, you: false });
    await game.db.insert(counters).values({ playerId: p.id, key: seenKey(speciesNamed('Hedgerow').id), period: '', value: 1 });
    expect((await board(p)).entries[0]).toMatchObject({ username: names[0], sprite: 'hedgerow' });

    await Promise.all(Array.from({ length: 50 }, (_, i) => record(`mid_${i}_${randomUUID().slice(0, 6)}`, week, 500, 100 + i, 0)));
    await game.db.insert(towerRecords).values({ playerId: p.id, season: week, floor: 0, rounds: 1, speciesId: speciesNamed('Dewmote').id });
    const long = await board(p);
    expect(long.entries).toHaveLength(50);
    expect(long.entries.some(({ you }) => you)).toBe(false);
    expect(long.you).toMatchObject({ username: p.username, floor: 0, you: true, sprite: 'dewmote' });
    expect(long.you!.rank).toBe((await game.db.select().from(towerRecords).where(eq(towerRecords.season, week))).length);
    expect(long.you!.rank).toBeGreaterThan(54);
  });
  it('keeps the better of two climbs', async () => {
    const entered = await atFloor(3);
    const { p, team, leave } = entered;
    await setRun(entered.run.id, { rounds: 40 });
    await beat(entered);
    const first = (await board(p)).you!;
    expect(first).toMatchObject({ floor: 3 });
    expect(first.rounds).toBeGreaterThan(40);
    await leave();
    const again: TowerStep = (await p.call('post', '/tower/runs', { creatureIds: team, floor: 1 })).body;
    const second = { p, climb: () => p.call('post', `/tower/runs/${again.tower.run!.id}/climb`) };
    await beat(second);
    expect((await board(p)).you).toEqual({ ...first, rank: expect.any(Number) });
    await setRun(again.tower.run!.id, { floor: 3, rounds: 5, offers: [] });
    const quicker = await beat(second);
    expect((await board(p)).you).toMatchObject({ floor: 3, rounds: 5 + quicker.battle.round });
  });
  it('charges a checkpoint start for the floors it skipped', async () => {
    const entered = await enter(11);
    await pickAll(entered);
    const end = await beat(entered);
    expect((await board(entered.p)).you).toMatchObject({ floor: 11, rounds: 10 * SKIPPED_FLOOR_ROUNDS + end.battle.round });
  });
});

describe('responses', () => {
  it('show no seeds or enemy internals', async () => {
    const entered = await atFloor(10);
    const { p, climb } = entered;
    const step: TowerStep = (await climb()).body;
    const shown = JSON.stringify([step, await look(p), await board(p)]);
    expect(shown).not.toMatch(/"(rng|seed|species|slots|grade|strength|startFloor|skillRanks|index|playerId|passwordHash)"/);
    expect(Object.keys(step.tower).sort()).toEqual(['best', 'bossEvery', 'checkpoints', 'eliteEvery', 'milestones', 'run', 'season', 'seasonBest']);
    expect(Object.keys(step.tower.run!).sort()).toEqual(['boons', 'floor', 'id', 'inBattle', 'next', 'offers', 'picksLeft', 'rounds', 'team']);
    expect(Object.keys(step.tower.run!.next).sort()).toEqual(['bossRule', 'firstReward', 'floor', 'foes', 'kind', 'level', 'theme']);
    await p.call('post', `/battles/${step.battle!.battle.id}/forfeit`);
    const open = await game.db.select().from(battles).where(and(eq(battles.playerId, p.id), eq(battles.status, 'active')));
    expect(open).toEqual([]);
    expect(await game.db.select().from(ledger).where(and(eq(ledger.playerId, p.id), like(ledger.key, 'tower:%')))).toEqual([]);
  });
  it('need a logged-in player', async () => {
    expect((await request(game.app).get('/api/tower')).status).toBe(401);
  });
});
