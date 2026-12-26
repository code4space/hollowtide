import { and, eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { AdventureStep, AdventureView, BattleStep, IslandNodeView } from '@hollowtide/contracts';
import { getNode } from '../../src/content/islands.js';
import { creatures, expeditions, islandProgress, ledger } from '../../src/db/schema.js';
import { grantReward } from '../../src/economy/ledger.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());
afterEach(() => { game.dice.next = null; });

type Player = Awaited<ReturnType<Game['join']>>;
const nodeIn = (view: AdventureView, id: string): IslandNodeView | undefined => view.islands[0]!.nodes.find((node) => node.id === id);
const balancesOf = async (p: Player) => (await p.call('get', '/player')).body.balances;
const look = async (p: Player): Promise<AdventureView> => (await p.call('get', '/adventure')).body;

async function setOut(campId: string | null = null, cleared: string[] = []) {
  const p = await game.join();
  // An affectionate lead changes nothing on the road
  p.starterId = (await game.give(p.id, 'Yaklet')).id;
  const ally = await game.give(p.id, 'Borealynx', { level: 20 });
  if (cleared.length) await game.db.insert(islandProgress).values({ playerId: p.id, islandId: 'drybell', cleared, revealed: [] });
  const team = [p.starterId, ally.id];
  const response = await p.call('post', '/adventure/expeditions', { islandId: 'drybell', campId, creatureIds: team });
  expect(response.status).toBe(201);
  const step: AdventureStep = response.body;
  const path = `/adventure/expeditions/${step.adventure.expedition!.id}`;
  const move = (nodeId: string) => p.call('post', `${path}/move`, { nodeId });
  const choose = (choiceId: string) => p.call('post', `${path}/choose`, { choiceId });
  return { p, ally, team, path, move, choose, step };
}
async function win(p: Player, step: AdventureStep, hp?: number): Promise<BattleStep> {
  const { battle } = step.battle!;
  await game.rig(battle.id, (u) => { if (u.side === 1) Object.assign(u, { hp: 1, maxHp: 1, barrier: 0, atk: 1, def: 1 }); else if (hp) u.hp = Math.round(u.maxHp * hp); });
  return game.playOut(p, battle);
}

describe('the first landing', () => {
  it('says who may wait there, for the team as it is', async () => {
    const p = await game.join();
    const lead = await game.give(p.id, 'Lampinch', { level: 1 });
    await p.call('put', '/player/loadout', { creatureIds: [lead.id] });
    expect(nodeIn(await look(p), 'landing')!.foes!.elements.toSorted()).toEqual(['gale', 'venom']);
    const strong = await game.give(p.id, 'Borealynx', { level: 30 });
    await p.call('put', '/player/loadout', { creatureIds: [strong.id] });
    expect(nodeIn(await look(p), 'landing')!.foes!.elements).toEqual(['tide', 'gale']);
  });
});

describe('coming after', () => {
  it('lets a friend join a running trip, fresh, as long as there is room', async () => {
    const { p, path, move } = await setOut();
    const late = await game.give(p.id, 'Quarrat', { level: 3 });
    const more = await game.give(p.id, 'Hopfuse', { level: 3 });
    const joined = await p.call('post', `${path}/join`, { creatureId: late.id });
    expect(joined.status).toBe(200);
    expect(joined.body.adventure.expedition.team).toEqual([expect.anything(), expect.anything(), expect.objectContaining({ creatureId: late.id, health: 100 })]);
    expect((await p.call('post', `${path}/join`, { creatureId: more.id })).body.error.code).toBe('trip_full');
    const fight = (await move('landing')).body as AdventureStep;
    expect(fight.battle!.battle.units.filter(({ side }) => side === 0).map(({ name }) => name)).toContain('Quarrat');
  });
  it('turns away a twin, a stranger, and anybody during a fight', async () => {
    const { p, path, move, ally } = await setOut();
    const join = async (creatureId: string) => (await p.call('post', `${path}/join`, { creatureId })).body.error?.code;
    const other = await game.join();
    const stranger = await game.give(other.id, 'Quarrat');
    const late = await game.give(p.id, 'Quarrat');
    expect(await join(ally.id)).toBe('duplicate_species');
    expect(await join(stranger.id)).toBe('not_found');
    await move('landing');
    expect(await join(late.id)).toBe('battle_active');
  });
});

describe('setting out', () => {
  it('shows the island without its secret, and only the first story', async () => {
    const p = await game.join();
    const view = await look(p);
    expect(view.expedition).toBeNull();
    expect(nodeIn(view, 'stair')).toBeUndefined();
    expect(nodeIn(view, 'kelp')!.exits).toEqual(['belltower']);
    expect(nodeIn(view, 'landing')!.story.length).toBeGreaterThan(0);
    expect(nodeIn(view, 'warden')).toMatchObject({ story: [], level: 9, foes: { count: 3 }, bossRule: { name: 'Tolling Bell' } });
    expect(JSON.stringify(view)).not.toContain('Dead Water');
  });
  it('tells the weather of a place before the fight', async () => {
    const view = await look(await game.join());
    expect(nodeIn(view, 'kelp')!.weather).toMatchObject({ id: 'springTide', name: 'Spring Tide', elements: ['tide', 'frost'] });
    expect(nodeIn(view, 'warden')!.weather).toBeNull();
  });
  it('allows one expedition, with your own creatures', async () => {
    const { p, team } = await setOut();
    const other = await game.join();
    expect((await p.call('post', '/adventure/expeditions', { islandId: 'drybell', campId: null, creatureIds: team })).body.error.code).toBe('expedition_active');
    expect((await other.call('post', '/adventure/expeditions', { islandId: 'drybell', campId: null, creatureIds: team })).status).toBe(404);
    expect((await other.call('post', '/adventure/expeditions', { islandId: 'nowhere', campId: null, creatureIds: [other.starterId] })).status).toBe(404);
  });
  it('starts from a camp only after reaching it', async () => {
    const p = await game.join();
    const start = (campId: string) => p.call('post', '/adventure/expeditions', { islandId: 'drybell', campId, creatureIds: [p.starterId] });
    expect((await start('hut')).body.error.code).toBe('camp_not_reached');
    await game.db.insert(islandProgress).values({ playerId: p.id, islandId: 'drybell', cleared: ['landing', 'hut'], revealed: [] });
    expect((await start('landing')).body.error.code).toBe('camp_not_reached');
    expect((await start('hut')).body.adventure.expedition).toMatchObject({ nodeId: 'hut', moves: ['crossing'] });
  });
});

describe('travel', () => {
  it('refuses to skip ahead, reach hidden places or use another player\'s expedition', async () => {
    const { move, path } = await setOut('hut', ['landing', 'hut']);
    for (const target of ['warden', 'stair', 'bellfoot', 'landing']) expect((await move(target)).body.error.code).toBe('not_reachable');
    const other = await game.join();
    expect((await other.call('post', `${path}/move`, { nodeId: 'crossing' })).status).toBe(404);
    expect((await other.call('post', `${path}/leave`)).status).toBe(404);
  });
  it('opens one battle when a move is sent many times at once', async () => {
    const { move } = await setOut();
    const all = await Promise.all(Array.from({ length: 5 }, () => move('landing')));
    expect(all.filter((r) => r.status === 200)).toHaveLength(1);
    expect(all.filter((r) => r.status === 409)).toHaveLength(4);
  });
  it('keeps the player in the battle until it is settled', async () => {
    const { p, move, path } = await setOut();
    const step: AdventureStep = (await move('landing')).body;
    expect(step.battle!.battle).toMatchObject({ mode: 'adventure', boss: null });
    expect(step.battle!.opening!.round).toBe(0);
    expect(step.adventure.expedition).toMatchObject({ inBattle: true, moves: [] });
    expect((await p.call('post', `${path}/leave`)).body.error.code).toBe('battle_active');
    expect((await move('tidepools')).status).toBe(409);
  });
});

describe('fights', () => {
  it('carry health to the next fight, then a camp restores it', async () => {
    const { p, ally, move, step: start } = await setOut();
    expect(start.adventure.expedition!.team.map((member) => member.health)).toEqual([100, 100]);
    const first: AdventureStep = (await move('landing')).body;
    const { battle } = first.battle!;
    await game.rig(battle.id, (u) => { if (u.id === 'a1') u.hp = Math.round(u.maxHp * 0.3); });
    const end = await win(p, first);
    const left = end.battle.units.find((unit) => unit.id === 'a1')!;
    const after = (await look(p)).expedition!;
    const hurt = after.team.find((m) => m.creatureId === ally.id)!;
    // Critical hits may heal it on the way
    expect(hurt.health).toBeLessThan(100);
    expect(hurt.health / 100).toBeCloseTo(left.hp / left.maxHp, 1);
    expect(after.moves).toEqual(['tidepools', 'wreck']);

    const second: AdventureStep = (await move('tidepools')).body;
    const opened = second.battle!.opening!.units.find((unit) => unit.id === 'a1')!;
    expect(opened.hp / opened.maxHp).toBeCloseTo(hurt.health / 100, 1);
    await win(p, second);

    const camp: AdventureStep = (await move('hut')).body;
    expect(camp.result!.balances).toEqual({ reed: 3 });
    expect(camp.adventure.expedition!.team.every((m) => m.health === 100)).toBe(true);
    expect(camp.adventure.islands[0]!.camps).toEqual(['hut']);
  });
  it('leave fainted members behind until a camp', async () => {
    const { p, ally, move } = await setOut();
    const first: AdventureStep = (await move('landing')).body;
    await game.rig(first.battle!.battle.id, (u) => { if (u.creatureId === p.starterId) Object.assign(u, { hp: 0, fainted: true }); });
    await win(p, first);
    const second: AdventureStep = (await move('tidepools')).body;
    expect(second.battle!.battle.units.filter((unit) => unit.side === 0)).toHaveLength(1);
    await win(p, second);
    expect((await look(p)).expedition!.team.find((m) => m.creatureId !== ally.id)!.health).toBe(0);
    expect(((await move('hut')).body as AdventureStep).adventure.expedition!.team.every((m) => m.health === 100)).toBe(true);
  });
  it('pay the first clear once, then the smaller repeat reward', async () => {
    const { p, team, path, move } = await setOut();
    const node = getNode('drybell', 'landing');
    const before = await balancesOf(p);
    const end = await win(p, (await move('landing')).body);
    expect(end.battle.rewards).toMatchObject({ balances: node.first, story: node.after });
    expect((await balancesOf(p)).draw).toBeGreaterThanOrEqual(before.draw + node.first!.draw!);
    expect((await p.call('post', `${path}/leave`)).body.adventure.expedition).toBeNull();

    const again: AdventureStep = (await p.call('post', '/adventure/expeditions', { islandId: 'drybell', campId: null, creatureIds: team })).body;
    const step: AdventureStep = (await p.call('post', `/adventure/expeditions/${again.adventure.expedition!.id}/move`, { nodeId: 'landing' })).body;
    expect((await win(p, step)).battle.rewards!.balances).toEqual(node.repeat);
    const paid = await game.db.select().from(ledger).where(and(eq(ledger.playerId, p.id), eq(ledger.key, 'adventure:drybell:landing:first')));
    expect(paid).toHaveLength(Object.keys(node.first!).length);
  });
  it.each(['fight', 'forfeit'])('end the expedition on a loss by %s, and take nothing else', async (how) => {
    const { p, ally, move } = await setOut();
    const step: AdventureStep = (await move('landing')).body;
    const { id } = step.battle!.battle;
    const before = await balancesOf(p);
    if (how === 'forfeit') await p.call('post', `/battles/${id}/forfeit`);
    else { await game.rig(id, (u) => { if (u.side === 0) Object.assign(u, { hp: 1, atk: 1 }); else u.atk = 9999; }); await game.playOut(p, step.battle!.battle); }
    const view = await look(p);
    expect(view.expedition).toBeNull();
    expect(nodeIn(view, 'landing')!.cleared).toBe(false);
    expect((await balancesOf(p)).draw).toBe(before.draw);
    expect((await p.call('get', `/roster/${ally.id}`)).status).toBe(200);
  });
  it('cannot be started as an arena battle', async () => {
    const p = await game.join();
    expect((await p.call('post', '/battles', { mode: 'adventure', creatureIds: [p.starterId] })).status).toBe(400);
  });
});

describe('events', () => {
  const atWreck = async () => {
    const run = await setOut();
    await win(run.p, (await run.move('landing')).body);
    const step: AdventureStep = (await run.move('wreck')).body;
    return { ...run, step };
  };
  it('show the odds first, then roll on the server', async () => {
    const { p, choose, move, step } = await atWreck();
    expect(step.adventure.expedition!.choices[0]).toMatchObject({ id: 'hold', outcomes: [{ chance: 60 }, { chance: 40 }] });
    expect((await move('hut')).status).toBe(409);
    const healthBefore = (await look(p)).expedition!.team.map((m) => m.health);
    game.dice.next = 0.61;
    const hurt: AdventureStep = (await choose('hold')).body;
    expect(hurt.result!.text).toContain('beam');
    expect(hurt.adventure.expedition!.team.map((m) => m.health)).toEqual(healthBefore.map((h) => expect.closeTo(h - 15, 0)));
  });
  it('pay once when a choice is sent many times', async () => {
    const { p, choose } = await atWreck();
    const before = await balancesOf(p);
    game.dice.next = 0;
    const all = await Promise.all(Array.from({ length: 5 }, () => choose('hold')));
    expect(all.filter((r) => r.status === 200)).toHaveLength(1);
    const after = await balancesOf(p);
    expect([after.shell - before.shell, after.dust - before.dust]).toEqual([1, 22]);
  });
  it('reveal the hidden stair for good', async () => {
    const { p, path, choose } = await atWreck();
    const found: AdventureStep = (await choose('log')).body;
    expect(nodeIn(found.adventure, 'stair')).toMatchObject({ kind: 'hidden', cleared: false });
    await p.call('post', `${path}/leave`);
    expect(nodeIn(await look(p), 'kelp')!.exits).toEqual(['belltower', 'stair']);
  });
  it('reject unknown choices and invented results', async () => {
    const { p, path, choose } = await atWreck();
    expect((await choose('treasure')).body.error.code).toBe('no_choice');
    expect((await p.call('post', `${path}/choose`, { choiceId: 'hold', outcome: 0 })).status).toBe(400);
  });
});

describe('the Warden', () => {
  it('completes the island, tells the ending and pays once', async () => {
    const { p, team, move } = await setOut('bellfoot', ['bellfoot']);
    const node = getNode('drybell', 'warden');
    const step: AdventureStep = (await move('warden')).body;
    expect(step.battle!.battle.boss).toMatchObject({ name: 'Tolling Bell', phase: 1 });
    const end = await win(p, step);
    expect(end.battle.rewards).toMatchObject({ balances: { ...node.first, bell: 1 }, story: node.after });
    const view = await look(p);
    expect(view.expedition).toBeNull();
    expect(view.islands[0]!.completed).toBe(true);
    expect(view.islands.map(({ unlocked }) => unlocked)).toEqual([true, true, false, false, false]);

    const again: AdventureStep = (await p.call('post', '/adventure/expeditions', { islandId: 'drybell', campId: 'bellfoot', creatureIds: team })).body;
    const rematch: AdventureStep = (await p.call('post', `/adventure/expeditions/${again.adventure.expedition!.id}/move`, { nodeId: 'warden' })).body;
    expect((await win(p, rematch)).battle.rewards!.balances).toEqual({ ...node.repeat, bell: 1 });
  });
});

describe('a team that changes on the way', () => {
  it('cannot evolve until it is back', async () => {
    const p = await game.join();
    await game.db.transaction((tx) => grantReward(tx, p.id, { dust: 500 }, 'test', 'dust'));
    const ready = await game.give(p.id, 'Cinderkid', { level: 20 });
    const { adventure }: AdventureStep = (await p.call('post', '/adventure/expeditions', { islandId: 'drybell', campId: null, creatureIds: [ready.id] })).body;
    const evolve = () => p.call('post', `/roster/${ready.id}/evolve`, { targetSpeciesId: 2202 });
    expect((await evolve()).body.error.code).toBe('on_expedition');
    await p.call('post', `/adventure/expeditions/${adventure.expedition!.id}/leave`);
    expect((await evolve()).body.creature.species.id).toBe(2202);
  });
  it('goes on without an exiled member, and stops when nobody is left', async () => {
    const { p, ally, move, path } = await setOut();
    await game.db.update(creatures).set({ exiledAt: new Date() }).where(eq(creatures.id, ally.id));
    expect((await look(p)).expedition!.team).toHaveLength(1);
    await game.db.update(creatures).set({ exiledAt: new Date() }).where(eq(creatures.id, p.starterId));
    expect((await move('landing')).body.error.code).toBe('no_team');
    expect((await p.call('post', `${path}/leave`)).status).toBe(200);
    expect((await game.db.select().from(expeditions).where(eq(expeditions.playerId, p.id)))[0]!.status).toBe('left');
  });
});
