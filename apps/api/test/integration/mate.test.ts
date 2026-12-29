import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { BattleStep, BattleView, MateBody, TowerStep } from '@hollowtide/contracts';
import { WIN_REWARDS } from '../../src/content/economy.js';
import { BY_HAND } from '../../src/content/mate.js';
import { battles, players, sleeperProgress } from '../../src/db/schema.js';
import { count } from '../../src/modules/journal/counters.js';
import { depart, openIsland, type Player } from './adventure-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());
afterEach(() => { game.dice.next = null; });

const won = (p: Player, battlesWon: number, wardensBeaten = 0) => game.db.transaction((tx) => count(tx, p.id, { battlesWon, wardensBeaten }));
async function crew(wins = 30, wardens = 0) {
  const p = await game.join();
  const ally = await game.give(p.id, 'Borealynx', { level: 20 });
  await won(p, wins, wardens);
  return { p, ally, team: [p.starterId, ally.id] };
}
async function fight(wins = 30, wardens = 0) {
  const { p, ally, team } = await crew(wins, wardens);
  const { battle } = (await p.call('post', '/battles', { mode: 'normal', creatureIds: team })).body as BattleStep;
  return { p, ally, battle };
}
const lead = (p: Player, { id, version }: BattleView, body: Partial<MateBody> = {}) => p.call('post', `/battles/${id}/mate`, { version, stance: 'balanced', ...body });
const refusalOf = async (sent: ReturnType<typeof lead>) => {
  const { status, body } = await sent;
  return [status, body.error.code, body.error.message];
};
const weaken = (id: string) => game.rig(id, (unit) => { if (unit.side === 1) Object.assign(unit, { hp: 1, maxHp: 1, barrier: 0, atk: 1, def: 1 }); });
async function playOut(p: Player, battle: BattleView, stance: MateBody['stance'] = 'balanced'): Promise<BattleStep[]> {
  const steps: BattleStep[] = [{ battle, events: [] }];
  while (steps.at(-1)!.battle.winner === null) {
    if (steps.length > 200) throw new Error('Battle did not end');
    const answer = await lead(p, steps.at(-1)!.battle, { stance });
    expect(answer.status, JSON.stringify(answer.body)).toBe(200);
    steps.push(answer.body);
  }
  return steps.slice(1);
}

describe('the first mate at the helm', () => {
  it('stays away until thirty fights are won, whatever the browser sends', async () => {
    const { p, battle } = await fight(29);
    expect(battle.mate).toBeNull();
    expect((await refusalOf(lead(p, battle))).slice(0, 2)).toEqual([403, 'feature_locked']);
  });
  it('offers its orders, and keeps the one about great beasts for later', async () => {
    const { p, battle } = await fight(30, 2);
    expect(battle.mate).toMatchObject({ blocked: null });
    expect(battle.mate!.stances.map(({ id, open, opensWith }) => [id, open, opensWith])).toEqual([
      ['balanced', true, null], ['aggressive', true, null], ['defensive', true, null], ['boss', false, 'Beat 3 Wardens'],
    ]);
    expect((await refusalOf(lead(p, battle, { stance: 'boss' }))).slice(0, 2)).toEqual([409, 'stance_closed']);
    await won(p, 0, 1);
    expect((await lead(p, battle, { stance: 'boss' })).status).toBe(200);
  });
  it('makes one decision for each request, and says why', async () => {
    const { p, battle } = await fight();
    const { body } = await lead(p, battle) as { body: BattleStep };
    expect(body.mate).toEqual({ action: expect.objectContaining({ type: expect.any(String) }), why: expect.any(String) });
    expect(body.battle.version).toBe(battle.version + 1);
    expect(body.battle.mate).toMatchObject({ blocked: null });
    // Then the player may take over
    const { body: own } = await p.call('post', `/battles/${battle.id}/actions`, { version: body.battle.version, action: { type: 'defend' } }) as { body: BattleStep };
    expect(own.battle.version).toBe(battle.version + 2);
    expect(own.mate).toBeUndefined();
  });
  it('gives a command without ending the turn, and never says the same twice in a row', async () => {
    const { p, battle } = await fight();
    const steps = await playOut(p, battle);
    let before = battle;
    for (const { battle: after, mate } of steps) {
      if (mate!.action.type === 'command') expect([after.activeUnit, after.round]).toEqual([before.activeUnit, before.round]);
      before = after;
    }
    const said = steps.map(({ mate }) => mate!.why);
    for (const [i, line] of said.slice(1).entries()) expect(line).not.toBe(said[i]);
  });
  it('answers an old version like any action, and plays only one of several requests', async () => {
    const { p, battle } = await fight();
    const answers = await Promise.all(Array.from({ length: 4 }, () => lead(p, battle)));
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409, 409, 409]);
    expect((await refusalOf(lead(p, battle))).slice(0, 2)).toEqual([409, 'stale_battle']);
  });
  it('ends a fight and earns exactly what the player would', async () => {
    const ends = [];
    for (const byHand of [true, false]) {
      const { p, battle } = await fight();
      game.dice.next = 0.5;
      await weaken(battle.id);
      const before = (await p.call('get', '/player')).body;
      const { battle: end } = byHand ? await game.playOut(p, battle) : (await playOut(p, battle)).at(-1)!;
      const after = (await p.call('get', '/player')).body;
      expect(end.winner).toBe(0);
      expect(end.mate).toBeNull();
      ends.push({ rewards: end.rewards!.balances, gained: after.balances.draw - before.balances.draw, wins: after.record.wins - before.record.wins });
    }
    expect(ends[1]).toEqual(ends[0]);
    expect(ends[1]!.rewards).toMatchObject({ draw: WIN_REWARDS.normal.draw });
  });
  it('takes no order for the fight of somebody else, nor one it does not know', async () => {
    const [{ battle }, { p: other }] = [await fight(), await crew()];
    expect((await lead(other, battle)).status).toBe(404);
    expect((await lead(other, battle, { stance: 'reckless' as 'boss' })).status).toBe(400);
  });
});

describe('fights that stay with the player', () => {
  const refused = async (p: Player, battle: BattleView, why: string) => {
    expect(battle.mate!.blocked).toBe(why);
    expect(await refusalOf(lead(p, battle))).toEqual([409, 'mate_blocked', why]);
  };
  const again = async (p: Player) => (await p.call('get', '/battles/active')).body.battle as BattleView;

  it('are those with a friend on the table', async () => {
    const { p, ally, team } = await crew();
    const answer = await p.call('post', '/battles', { mode: 'highStakes', creatureIds: team, wagerId: ally.id });
    expect(answer.status).toBe(201);
    await refused(p, answer.body.battle, BY_HAND.highStakes);
  });
  it('are practice fights and trials', async () => {
    const { p } = await crew();
    const { battle } = (await p.call('post', '/practice/turns/start')).body as BattleStep;
    await refused(p, battle, BY_HAND.drill);
    const { p: second, battle: trial, ally } = await fight();
    await game.db.update(battles).set({ mode: 'trial', trial: { creatureId: ally.id, target: 1 } }).where(eq(battles.id, trial.id));
    await refused(second, await again(second), BY_HAND.trial);
  });
  it('are Wardens nobody has beaten, and only those', async () => {
    for (const completed of [false, true]) {
      const { p, team } = await crew();
      await openIsland(game, p, 'drybell', { cleared: ['bellfoot'], completed });
      const { move } = await depart(p, 'drybell', 'bellfoot', team);
      const { battle } = (await move('warden')).body.battle as BattleStep;
      expect(battle.boss).not.toBeNull();
      if (completed) expect((await lead(p, battle)).status).toBe(200);
      else await refused(p, battle, BY_HAND.warden);
    }
  });
  it('are depths where nothing has been put to sleep yet', async () => {
    const { p, team } = await crew();
    await openIsland(game, p, 'lanternmire');
    const reached = await p.call('post', '/deep/fights', { sleeperId: 'harrowhull', depth: 1, creatureIds: team });
    const { battle } = reached.body as BattleStep;
    await refused(p, battle, BY_HAND.sleeper);
    await game.db.insert(sleeperProgress).values({ playerId: p.id, sleeperId: 'harrowhull', depth: 1, tries: 1, wins: 1 })
      .onConflictDoUpdate({ target: [sleeperProgress.playerId, sleeperProgress.sleeperId], set: { depth: 1 } });
    expect((await lead(p, await again(p))).status).toBe(200);
  });
  it('are floors of the Spire above the best one', async () => {
    const { p, team } = await crew();
    const { tower } = (await p.call('post', '/tower/runs', { creatureIds: team, floor: 1 })).body as TowerStep;
    const { battle } = ((await p.call('post', `/tower/runs/${tower.run!.id}/climb`)).body as TowerStep).battle!;
    await refused(p, battle, BY_HAND.spire);
    await game.db.update(players).set({ towerBest: 1 }).where(eq(players.id, p.id));
    expect((await lead(p, await again(p))).status).toBe(200);
  });
});
