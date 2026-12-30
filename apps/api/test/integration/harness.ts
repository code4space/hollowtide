import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { Client } from 'pg';
import { pino } from 'pino';
import request from 'supertest';
import { inject } from 'vitest';
import { createApp, type AppOptions } from '../../src/app.js';
import { loadConfig } from '../../src/config.js';
import type { AuthResponse, BattleAction, BattleStep, BattleView } from '@hollowtide/contracts';
import { grantReward, type Amounts } from '../../src/economy/ledger.js';
import { speciesNamed } from '../../src/content/species.js';
import { finishGuide } from '../../scripts/seed/guide.js';
import { connect } from '../../src/db/client.js';
import { battles, creatures } from '../../src/db/schema.js';
import type { BattleState, Unit } from '../../src/engine/types.js';
import { createLive } from '../../src/live/live.js';

export async function startGame(limits: AppOptions['limits'] = { auth: 10_000, failedLogins: 10_000, game: 100_000, newcomers: 10_000, changes: 10_000, admin: { signIn: 10_000, use: 100_000 } }) {
  const name = `t_${randomUUID().replaceAll('-', '')}`;
  const url = (database: string) => `postgres://postgres:local@127.0.0.1:${inject('postgresPort')}/${database}`;
  const admin = new Client({ connectionString: url('postgres') });
  await admin.connect();
  await admin.query(`create database ${name} template game_template`);
  await admin.end();
  const { db, close } = connect(url(name));

  const dice = { next: null as number | null };
  const logger = pino({ level: 'silent' });
  const options = { db, config: loadConfig({ NODE_ENV: 'test' }), logger, live: createLive({ db, logger }), limits, random: () => dice.next ?? Math.random() };
  const app = createApp(options);

  async function join(withStarter = true, guided = false) {
    const username = `p${randomUUID().slice(0, 8)}`;
    const signup = await request(app).post('/api/auth/register').set('x-requested-with', 'game').send({ username, password: 'long-enough-1' });
    const { accessToken, player } = signup.body as AuthResponse;
    const call = (method: 'get' | 'post' | 'put' | 'patch' | 'delete', path: string, body?: object) =>
      request(app)[method](`/api${path}`).set('authorization', `Bearer ${accessToken}`).send(body);
    if (!guided) await finishGuide(db, player.id);
    let starterId = '';
    if (withStarter) {
      const { body } = await call('get', '/starter');
      starterId = (await call('post', '/starter', { speciesId: body.options[0].id })).body.id;
    }
    return { username, id: player.id, token: accessToken, call, starterId, cookie: signup.get('set-cookie')![0]! };
  }
  type Player = Awaited<ReturnType<typeof join>>;

  const give = async (playerId: string, species: string, values: Partial<typeof creatures.$inferInsert> = {}) =>
    (await db.insert(creatures).values({ playerId, speciesId: speciesNamed(species).id, temperament: 'even', ...values }).returning())[0]!;
  const stock = (playerId: string, amounts: Amounts) => db.transaction((tx) => grantReward(tx, playerId, amounts, 'test', randomUUID()));
  const rig = (battleId: string, change: (unit: Unit) => void) => rigState(battleId, ({ units }) => units.forEach(change));
  async function rigState(battleId: string, change: (state: BattleState) => void) {
    const [row] = await db.select().from(battles).where(eq(battles.id, battleId));
    change(row!.state);
    await db.update(battles).set({ state: row!.state }).where(eq(battles.id, battleId));
  }
  async function playOut(player: Player, battle: BattleView, choose = attackWeakest): Promise<BattleStep> {
    let step: BattleStep = { battle, events: [] };
    for (let i = 0; step.battle.winner === null; i++) {
      if (i > 200) throw new Error('Battle did not end');
      const response = await player.call('post', `/battles/${battle.id}/actions`, { version: step.battle.version, action: choose(step.battle) });
      if (response.status !== 200) throw new Error(`Action failed: ${JSON.stringify(response.body)}`);
      step = response.body;
    }
    return step;
  }
  return { app, db, dice, live: options.live, join, give, stock, rig, rigState, playOut, close, restart: (changes: Partial<typeof options> = {}) => createApp({ ...options, ...changes }) };
}

export function attackWeakest(battle: BattleView): BattleAction {
  // The forecast only lists foes in reach
  const inReach = new Set(battle.forecast.filter(({ action }) => action === 'attack').map(({ target: id }) => id));
  const foes = battle.units.filter((unit) => unit.side === 1 && unit.hp > 0 && (!inReach.size || inReach.has(unit.id)));
  const target = foes.find((unit) => unit.effects.taunting) ?? foes.reduce((low, unit) => (unit.hp < low.hp ? unit : low));
  return { type: 'attack', target: target.id };
}
export type Game = Awaited<ReturnType<typeof startGame>>;
