import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AdventureStep, BattleStep, BattleView, CaptainSheet, CommandId, DuelView, TowerStep } from '@hollowtide/contracts';
import { COMMAND_IDS, COMMAND_SLOTS, COMMANDS, FIRST_COMMANDS, RESOLVE, RIVAL_COMMANDS } from '../../src/content/captain.js';
import { withFeats } from '../../src/modules/battle/feats.js';
import { findIsland, ISLANDS } from '../../src/content/islands.js';
import { JOURNEY } from '../../src/content/journey.js';
import { battles, counters, islandProgress, players, towerRuns } from '../../src/db/schema.js';
import { depart, setOut, win, type Player } from './adventure-kit.js';
import { openArena, until, type Arena, type Entrant } from './duel-kit.js';
import { attackWeakest, type Game } from './harness.js';

let arena: Arena, game: Game;
beforeAll(async () => { arena = await openArena(); game = arena.game; });
afterAll(() => arena.close());

const sheet = async (p: Player): Promise<CaptainSheet> => (await p.call('get', '/captain')).body;
const choose = (p: Player, commandIds: CommandId[]) => p.call('put', '/captain', { commandIds });
const chosenOn = ({ commands }: CaptainSheet) => commands.filter(({ chosen }) => chosen).map(({ id }) => id);
const learn = (playerId: string, ...islands: string[]) => game.db.insert(islandProgress).values(islands.map((islandId) => ({ playerId, islandId, cleared: [], revealed: [], completed: true })));
const carried = ({ captain }: BattleView) => captain?.commands.map(({ id }) => id);
const arenaFight = async (p: Player): Promise<BattleStep> => (await p.call('post', '/battles', { mode: 'normal', creatureIds: [p.starterId] })).body;
const beforeCompany = (p: Player) => game.db.update(players).set({ journeyStep: JOURNEY.findIndex(({ id }) => id === 'landing') }).where(eq(players.id, p.id));

describe('the commands of a player', () => {
  it('begin with the first four, and tell where the others are learned', async () => {
    const known = await sheet(await game.join());
    expect(known).toMatchObject({ slots: COMMAND_SLOTS, resolve: { start: RESOLVE.start, most: RESOLVE.most } });
    expect(known.commands.map(({ id }) => id)).toEqual(COMMAND_IDS);
    expect(chosenOn(known)).toEqual(FIRST_COMMANDS);
    for (const { id, known: isKnown, learnedFrom, facts } of known.commands) {
      const { taughtBy } = COMMANDS[id];
      expect([isKnown, learnedFrom], id).toEqual([!taughtBy, taughtBy ? findIsland(taughtBy)!.name : null]);
      expect(facts.length).toBeGreaterThan(0);
    }
  });
  it('grow with every island that is finished, not with one that is only begun', async () => {
    const p = await game.join();
    await game.db.insert(islandProgress).values({ playerId: p.id, islandId: 'kiln', cleared: ['gate'], revealed: [], completed: false });
    for (const [i, { id }] of ISLANDS.entries()) {
      if (id === 'kiln') await game.db.update(islandProgress).set({ completed: true }).where(eq(islandProgress.playerId, p.id));
      else await learn(p.id, id);
      const known = (await sheet(p)).commands.filter((command) => command.known).map((command) => command.id);
      expect(known).toContain(COMMAND_IDS.find((command) => COMMANDS[command].taughtBy === id));
      expect(known.length).toBeGreaterThanOrEqual(FIRST_COMMANDS.length + i + 1);
    }
  });
  it('are announced by the Warden who teaches them, only the first time', async () => {
    const { p, move, ally } = await setOut(game, 'drybell', 'bellfoot');
    const { battle } = await win(game, p, (await move('warden')).body);
    const { id, name, description } = COMMANDS.toll;
    expect(battle.rewards!.learned).toEqual({ id, name, description });
    expect((await sheet(p)).commands.find((command) => command.id === id)!.known).toBe(true);
    const again = await depart(p, 'drybell', 'bellfoot', [p.starterId, ally.id]);
    expect((await win(game, p, (await again.move('warden')).body)).battle.rewards!.learned).toBeUndefined();
  });
  it('are chosen, at most four, each once, and only learned ones', async () => {
    const p = await game.join();
    await learn(p.id, 'drybell');
    const saved = await choose(p, ['toll', 'gap']);
    expect(saved.status).toBe(200);
    expect(chosenOn(saved.body).sort()).toEqual(['gap', 'toll']);
    const refused = async (ids: unknown[]) => { const { status, body } = await p.call('put', '/captain', { commandIds: ids }); return [status, body.error.code]; };
    expect(await refused(['press', 'press'])).toEqual([422, 'command_twice']);
    expect(await refused(['press', 'notYet'])).toEqual([422, 'command_unknown']);
    for (const bad of [[], ['press', 'brace', 'mend', 'gap', 'toll'], ['shout'], [null]]) expect((await refused(bad))[0]).toBe(400);
    expect((await p.call('put', '/captain', { commandIds: ['press'], resolve: 5 })).status).toBe(400);
    expect(chosenOn(await sheet(p)).sort()).toEqual(['gap', 'toll']);
  });
  it('stay shut until the second friend', async () => {
    const p = await game.join();
    await beforeCompany(p);
    for (const answer of [await p.call('get', '/captain'), await choose(p, ['press'])]) expect([answer.status, answer.body.error.code]).toEqual([403, 'feature_locked']);
  });
});

describe('a captain in battle', () => {
  it('brings the chosen commands to the next battle, not to the one that runs', async () => {
    const p = await game.join();
    const first = await arenaFight(p);
    expect(carried(first.battle)).toEqual(FIRST_COMMANDS);
    await choose(p, ['gap', 'mend']);
    expect(carried((await p.call('get', '/battles/active')).body.battle)).toEqual(FIRST_COMMANDS);
    await p.call('post', `/battles/${first.battle.id}/forfeit`);
    expect(carried((await arenaFight(p)).battle)!.sort()).toEqual(['gap', 'mend']);
  });
  it('speaks once a round through the usual door, and keeps the turn', async () => {
    const p = await game.join();
    const { battle } = await arenaFight(p);
    await game.rigState(battle.id, (state) => { state.captains![0]!.resolve = 2; for (const unit of state.units) if (unit.side === 1) unit.atk = 1; });
    const speak = (version: number, action: object) => p.call('post', `/battles/${battle.id}/actions`, { version, action });
    const spoken = await speak(battle.version, { type: 'command', commandId: 'press' });
    expect(spoken.status).toBe(200);
    expect(spoken.body.battle).toMatchObject({ activeUnit: battle.activeUnit, version: battle.version + 1, captain: { resolve: 0, spoken: true } });
    const twice = await speak(battle.version + 1, { type: 'command', commandId: 'gap' });
    expect([twice.status, twice.body.error.message]).toEqual([422, 'One command each round']);
    expect((await speak(battle.version + 1, { type: 'command', commandId: 'toll', target: 'b0' })).body.error.message).toBe('You do not have that command with you');
    for (const bad of [{ type: 'command' }, { type: 'command', commandId: 'shout' }, { type: 'item', itemId: 'balm' }]) expect((await speak(battle.version + 1, bad)).status).toBe(400);
    expect((await speak(battle.version, attackWeakest(battle))).status).toBe(409);
    expect((await speak(battle.version + 1, attackWeakest(spoken.body.battle))).status).toBe(200);
  });
  it('is nobody before the feature opens', async () => {
    const p = await game.join();
    await beforeCompany(p);
    const { move } = await depart(p, 'drybell', null, [p.starterId]);
    const { battle } = ((await move('landing')).body as AdventureStep).battle!;
    expect(battle).toMatchObject({ captain: null, rivalResolve: null });
  });
  it('stands against another one only in high stakes', async () => {
    const p = await game.join();
    const ally = await game.give(p.id, 'Borealynx', { level: 5 });
    const { battle } = (await p.call('post', '/battles', { mode: 'highStakes', creatureIds: [p.starterId, ally.id], wagerId: ally.id })).body as BattleStep;
    expect(battle.rivalResolve).toEqual(expect.any(Number));
    const [row] = await game.db.select().from(battles).where(eq(battles.id, battle.id));
    expect(row!.state.captains![1]!.commands.map(({ id }) => id)).toEqual(RIVAL_COMMANDS);
    expect((await arenaFight(await game.join())).battle.rivalResolve).toBeNull();
  });
  it('starts a climb with more Resolve once it has a Steady Voice', async () => {
    const p = await game.join();
    const { tower } = (await p.call('post', '/tower/runs', { creatureIds: [p.starterId], floor: 1 })).body as TowerStep;
    const { id } = tower.run!;
    await game.db.update(towerRuns).set({ boons: ['pockets'] }).where(eq(towerRuns.id, id));
    const { battle } = (await p.call('post', `/tower/runs/${id}/climb`)).body as TowerStep;
    expect(battle!.opening!.captain!.resolve).toBe(RESOLVE.start + 1);
  });
  it('does not make a win clean by calling the fallen back', async () => {
    const p = await game.join();
    await learn(p.id, 'lanternmire');
    await choose(p, ['notYet']);
    const ally = await game.give(p.id, 'Borealynx', { level: 5 });
    const { battle } = (await p.call('post', '/battles', { mode: 'normal', creatureIds: [p.starterId, ally.id] })).body as BattleStep;
    const mine = battle.units.find(({ id }) => id === battle.activeUnit)!.id;
    const other = mine === 'a0' ? 'a1' : 'a0';
    await game.rigState(battle.id, (state) => {
      state.captains![0]!.resolve = RESOLVE.most;
      state.order = state.order.filter((id) => id !== other);
      state.turn = state.order.indexOf(mine);
      for (const unit of state.units) {
        if (unit.side === 1) Object.assign(unit, { hp: 1, maxHp: 1, barrier: 0, atk: 1, def: 1, anchored: false });
        if (unit.id === other) Object.assign(unit, { hp: 0, fainted: true });
      }
      state.feats = withFeats(state, [{ t: 'faint', unit: other }]).feats;
    });
    const called = await p.call('post', `/battles/${battle.id}/actions`, { version: battle.version, action: { type: 'command', commandId: 'notYet' } });
    expect(called.status, JSON.stringify(called.body)).toBe(200);
    expect((await game.playOut(p, called.body.battle)).battle.winner).toBe(0);
    const tallied = Object.fromEntries((await game.db.select().from(counters).where(eq(counters.playerId, p.id))).filter(({ period }) => period === '').map(({ key, value }) => [key, value]));
    expect(tallied.battlesWon).toBe(1);
    expect(tallied.cleanWins ?? 0).toBe(0);
  });
});

describe('two captains in a duel', () => {
  const pick = (player: Entrant, commandIds: CommandId[]) => player.call('PUT', '/captain', { commandIds });
  it('each bring their own, and never see what the other one carries', async () => {
    const [a, b] = [await arena.enter(), await arena.enter()];
    await learn(b.id, 'stillwater', 'vane');
    expect((await pick(a, ['press', 'gap'])).status).toBe(200);
    expect((await pick(b, ['turnTide', 'comeAbout'])).status).toBe(200);
    await arena.meet(a, b);
    const [mine, theirs] = [(await a.current())!, (await b.current())!];
    expect(carried(mine.battle)!.sort()).toEqual(['gap', 'press']);
    expect(carried(theirs.battle)!.sort()).toEqual(['comeAbout', 'turnTide']);
    for (const duel of [mine, theirs]) expect(duel.battle.rivalResolve).toBe(RESOLVE.start);
    expect(JSON.stringify([mine, a.steps()])).not.toMatch(/turnTide|comeAbout|Turn the Tide|Come About/);
  });
  it('hear each other speak, on both screens', async () => {
    const [a, b] = [await arena.enter(), await arena.enter()];
    await arena.meet(a, b);
    const { player, other, duel } = await arena.turnOf(a, b);
    const { status, body } = await player.act(duel, { type: 'command', commandId: 'brace' });
    expect(status).toBe(200);
    expect(body.events[0]).toMatchObject({ t: 'command', side: 0, id: 'brace' });
    const heard = await until(() => other.steps().find(({ events }) => events.some(({ t }) => t === 'command')), 'the word');
    expect(heard.events[0]).toMatchObject({ t: 'command', side: 1, id: 'brace' });
    const [own, rival]: DuelView[] = [(await player.current())!, (await other.current())!];
    expect(own!.battle.captain).toMatchObject({ resolve: 0, spoken: true });
    expect(rival!.battle).toMatchObject({ rivalResolve: 0, captain: { resolve: RESOLVE.start, spoken: false } });
    expect((await player.act(own!, { type: 'command', commandId: 'press' })).status).toBe(422);
    expect((await player.act(own!)).status).toBe(200);
  });
});
