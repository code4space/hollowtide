import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { AdventureStep } from '@hollowtide/contracts';
import { findIsland, getNode, ISLANDS } from '../../src/content/islands.js';
import { counters, expeditions } from '../../src/db/schema.js';
import { depart, healthOf, islandIn, look, nodeIn, openIsland, setOut, win } from './adventure-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());
afterEach(() => { game.dice.next = null; });

const bodyOf = async (response: PromiseLike<{ status: number; body: AdventureStep }>): Promise<AdventureStep> => {
  const { status, body } = await response;
  expect(status, JSON.stringify(body)).toBe(200);
  return body;
};
const codeOf = async (response: PromiseLike<{ body: { error: { code: string } } }>) => (await response).body.error.code;

describe('missions on the road', () => {
  const walked = async (playerId: string) => (await game.db.select().from(counters).where(eq(counters.playerId, playerId))).filter(({ key, period }) => period === '' && !key.startsWith('kin:')).map(({ key }) => key).sort();
  it('count a first visit, and later ones only after a fight', async () => {
    const { p, move, choose, path } = await setOut(game, 'vane', 'perch', { cleared: ['spindle'] });
    await bodyOf(move('spindle'));
    await bodyOf(choose('east'));
    await bodyOf(move('perch'));
    expect(await walked(p.id)).toEqual([]);
    await p.call('post', `${path}/leave`);

    const fresh = await setOut(game, 'vane', 'perch');
    await bodyOf(fresh.move('spindle'));
    await bodyOf(fresh.choose('east'));
    expect(await walked(fresh.p.id)).toEqual(['choicesMade', 'placesCleared']);
  });
});

describe('locked islands', () => {
  it('show a name and a reason, and nothing about their places', async () => {
    const p = await game.join();
    const view = await look(p);
    expect(view.islands.map(({ unlocked }) => unlocked)).toEqual([true, false, false, false, false]);
    expect(islandIn(view, 'lanternmire')).toEqual({
      id: 'lanternmire', name: 'Lanternmire', tagline: ISLANDS[1]!.tagline, levels: [10, 18], travelRule: null, unlocked: false, lockedBy: 'Drybell Cay', completed: false, nodes: [], camps: [],
    });
    for (const island of ISLANDS.slice(1)) for (const { name } of island.nodes) expect(JSON.stringify(view)).not.toContain(name);
  });
  it('refuse to be visited until the island before is finished', async () => {
    const p = await game.join();
    const go = (islandId: string, campId: string | null = null) => p.call('post', '/adventure/expeditions', { islandId, campId, creatureIds: [p.starterId] });
    for (const { id } of ISLANDS.slice(1)) expect((await go(id)).body.error.code).toBe('island_locked');
    await openIsland(game, p, 'kiln');
    expect((await go('vane')).body.error).toMatchObject({ code: 'island_locked', message: 'Finish Kiln Atoll first' });
    expect((await go('kiln', 'annealer')).body.error.code).toBe('camp_not_reached');
    expect((await go('kiln')).status).toBe(201);
  });
});

describe('fog', () => {
  const FOGGED = { name: 'In the fog', kind: 'unknown', level: null, exits: [], cleared: false, foes: null, bossRule: null, firstReward: null, story: [], weather: null, heat: null, bridges: [] };
  const places = ISLANDS.find(({ id }) => id === 'lanternmire')!.nodes;
  const unseen = (known: string[]) => places.filter(({ id, hidden }) => !hidden && !known.includes(id));

  it('sends nothing but a position for places out of sight', async () => {
    const { p } = await setOut(game, 'lanternmire');
    const response = await p.call('get', '/adventure');
    const island = islandIn(response.body, 'lanternmire');
    for (const { id, x, y } of unseen(['alder'])) expect(nodeIn(response.body, 'lanternmire', id)).toEqual({ id, x, y, ...FOGGED });
    const raw = JSON.stringify(island);
    for (const { name, before, after = [], choices = [] } of unseen(['alder'])) {
      for (const secret of [name, ...[...before, ...after].map(({ text }) => text), ...choices.map(({ label }) => label)]) expect(raw).not.toContain(JSON.stringify(secret).slice(1, -1));
    }
    for (const word of ['warden', 'elite', 'rival', 'Creeping', 'Lightless', 'hazel']) expect(raw).not.toContain(word);
    expect(island.nodes.map(({ id }) => id)).toEqual(island.nodes.map(({ id }) => id).toSorted());
  });
  it('clears around the traveller, and closes again behind', async () => {
    const { p, move, path } = await setOut(game, 'lanternmire');
    const known = async () => islandIn(await look(p), 'lanternmire').nodes.filter(({ kind }) => kind !== 'unknown').map(({ id }) => id);
    expect(await known()).toEqual(['alder']);
    const fight = await bodyOf(move('alder'));
    expect(await known()).toEqual(['alder', 'rush', 'sedge']);
    await win(game, p, fight);
    await win(game, p, await bodyOf(move('rush')));
    expect(await known()).toEqual(['alder', 'rush', 'teasel']);
    await p.call('post', `${path}/leave`);
    expect(await known()).toEqual(['alder', 'rush']);
  });
  it('lifts for good where a lamp is lit', async () => {
    const { p, move, path } = await setOut(game, 'lanternmire');
    await win(game, p, await bodyOf(move('alder')));
    const lit = await bodyOf(move('sedge'));
    expect(lit.result).toMatchObject({ text: expect.stringContaining('second match'), balances: getNode('lanternmire', 'sedge').first });
    expect(nodeIn(lit.adventure, 'lanternmire', 'hawthorn')).toMatchObject({ kind: 'camp', name: 'House on Stilts', story: [] });
    expect(nodeIn(lit.adventure, 'lanternmire', 'juniper')).toMatchObject({ kind: 'rival', level: 13 });
    expect(nodeIn(lit.adventure, 'lanternmire', 'moss')).toMatchObject({ kind: 'unknown' });
    await p.call('post', `${path}/leave`);
    expect(nodeIn(await look(p), 'lanternmire', 'hawthorn')).toMatchObject({ kind: 'camp' });
  });
  it('asks for strength at the far lamp, and stays if it gets none', async () => {
    const atLamp = async () => {
      const run = await setOut(game, 'lanternmire', 'hawthorn');
      await win(game, run.p, await bodyOf(run.move('juniper')));
      return { ...run, asked: await bodyOf(run.move('tansy')) };
    };
    const tired = await atLamp();
    expect(tired.asked.adventure.expedition!.choices.map(({ id }) => id)).toEqual(['climb', 'dark']);
    expect(nodeIn((await bodyOf(tired.choose('dark'))).adventure, 'lanternmire', 'fennel')).toMatchObject({ kind: 'unknown' });
    const { asked, choose } = await atLamp();
    const { adventure } = await bodyOf(choose('climb'));
    expect(nodeIn(adventure, 'lanternmire', 'fennel')).toMatchObject({ kind: 'event' });
    expect(nodeIn(adventure, 'lanternmire', 'hazel')).toBeUndefined();
    expect(healthOf(adventure)).toEqual(healthOf(asked.adventure).map((health) => expect.closeTo(health - 10, -0.5)));
  });
  it('gives the same answer for a hidden place as for no place', async () => {
    const { move, p } = await setOut(game, 'lanternmire', 'hawthorn');
    for (const target of ['hazel', 'nowhere', 'larch']) expect(await codeOf(move(target))).toBe('not_reachable');
    expect(JSON.stringify(await look(p))).not.toContain('hazel');
  });
});

describe('heat', () => {
  it('rises on the hot road, burns the team at the top, and clears at a camp', async () => {
    const { p, move, step } = await setOut(game, 'kiln');
    expect(step.adventure.expedition!.gauge).toMatchObject({ label: 'Heat', value: 0, max: 6, danger: false });
    expect(nodeIn(step.adventure, 'kiln', 'garden')).toMatchObject({ heat: 3, story: [] });
    await win(game, p, await bodyOf(move('jetty')));
    const warned = (await look(p)).expedition!.gauge!;
    expect(warned.text).toContain('Furnace Row +3.');
    expect(warned.text).toContain('The Only Shade +1.');
    await win(game, p, await bodyOf(move('row')));
    const before = healthOf(await look(p));
    const burned = await bodyOf(move('garden'));
    expect(burned.adventure.expedition!.gauge).toMatchObject({ value: 6, danger: true });
    expect(healthOf(burned.adventure)).toEqual(before.map((health) => expect.closeTo(health - 15, -0.5)));
    const hurt = burned.battle!.opening!.units.find(({ id }) => id === 'a1')!;
    expect(hurt.hp / hurt.maxHp).toBeLessThan(0.86);
    await win(game, p, burned);
    const rest = await bodyOf(move('annealer'));
    expect(rest.adventure.expedition!.gauge).toMatchObject({ value: 0, danger: false });
    expect(healthOf(rest.adventure)).toEqual([100, 100]);
  });
  it('drops at a spring, and never makes anyone faint', async () => {
    const { p, move, choose, step } = await setOut(game, 'kiln');
    await win(game, p, await bodyOf(move('jetty')));
    await move('shade');
    game.dice.next = 0.99;
    expect((await bodyOf(choose('carry'))).adventure.expedition!.gauge).toMatchObject({ value: 6, danger: true });
    const [row] = await game.db.select().from(expeditions).where(eq(expeditions.id, step.adventure.expedition!.id));
    await game.db.update(expeditions).set({ team: row!.team.map((member) => ({ ...member, health: 0.1 })) }).where(eq(expeditions.id, row!.id));
    const cooled = await bodyOf(move('cistern'));
    expect(cooled.adventure.expedition!.gauge).toMatchObject({ value: 3, danger: false });
    expect(healthOf(cooled.adventure)).toEqual([10, 10]);
    expect(healthOf((await bodyOf(move('garden'))).adventure)).toEqual([5, 5]);
  });
});

describe('wind', () => {
  it('holds one bridge and closes the other, until a vane turns it', async () => {
    const { p, move, choose, step } = await setOut(game, 'vane', 'perch');
    expect(step.adventure.expedition).toMatchObject({ wind: 'west', moves: ['spindle', 'shelf'], blocked: [] });
    expect(nodeIn(step.adventure, 'vane', 'perch')!.bridges).toEqual([{ to: 'shelf', wind: 'west' }]);
    await win(game, p, await bodyOf(move('shelf')));
    const stopped = (await look(p)).expedition!;
    expect(stopped).toMatchObject({ moves: ['perch', 'highvane'], blocked: [{ nodeId: 'letters', reason: 'The bridge to The Letter Room only holds in an east wind. The wind is west now.' }] });
    expect((await move('letters')).body.error).toMatchObject({ code: 'path_blocked', message: stopped.blocked[0]!.reason });

    const asked = await bodyOf(move('highvane'));
    expect(asked.adventure.expedition).toMatchObject({ moves: [], choices: [{ id: 'east' }, { id: 'west' }] });
    const turned = await bodyOf(choose('east'));
    expect(turned.adventure.expedition).toMatchObject({ wind: 'east', moves: ['shelf'] });
    const back = await bodyOf(move('shelf'));
    expect(back.battle).toBeNull();
    expect(back.adventure.expedition).toMatchObject({ inBattle: false, moves: ['highvane', 'letters'], blocked: [{ nodeId: 'perch' }] });
    expect((await bodyOf(move('letters'))).battle).not.toBeNull();
  });
  it('lets a vane turn again and again, but pays for it once', async () => {
    const { p, move, choose } = await setOut(game, 'vane', 'perch');
    await move('spindle');
    expect((await bodyOf(choose('east'))).result!.balances).toEqual(getNode('vane', 'spindle').first);
    await move('perch');
    const again = await bodyOf(move('spindle'));
    expect(again.adventure.expedition!.choices).toHaveLength(2);
    const second = await bodyOf(choose('west'));
    expect(second.result!.balances).toEqual({});
    expect(second.adventure.expedition).toMatchObject({ wind: 'west', blocked: [{ nodeId: 'crown' }] });
    expect(await codeOf(choose('east'))).toBe('no_choice');
    expect((await look(p)).expedition!.moves).toEqual(['perch']);
  });
  it('swings the secret ladder in only for those who read about it', async () => {
    const plain = await setOut(game, 'vane', 'perch');
    await win(game, plain.p, await bodyOf(plain.move('shelf')));
    await plain.move('highvane');
    expect((await bodyOf(plain.choose('west'))).adventure.expedition).toMatchObject({ moves: ['shelf'], blocked: [] });
    const reader = await setOut(game, 'vane', 'perch', { revealed: ['eye'] });
    await win(game, reader.p, await bodyOf(reader.move('shelf')));
    await reader.move('highvane');
    expect((await bodyOf(reader.choose('west'))).adventure.expedition!.moves).toEqual(['shelf', 'eye']);
  });
});

describe('seals', () => {
  it('keep the door shut until three are held, and last between expeditions', async () => {
    const { p, ally, move, choose, path, step } = await setOut(game, 'stillwater', 'tally', { cleared: ['bell'] });
    const team = [p.starterId, ally.id];
    expect(step.adventure.expedition).toMatchObject({
      moves: ['terrace', 'glass', 'moon'], gauge: { label: 'Seals', value: 1, max: 3 },
      blocked: ['crest', 'engine'].map((nodeId) => ({ nodeId, reason: 'The door opens for three seals. You hold one, so you need two more.' })),
    });
    expect(await codeOf(move('engine'))).toBe('path_blocked');
    await move('glass');
    const held = await bodyOf(choose('hold'));
    expect(held.adventure.expedition).toMatchObject({ gauge: { value: 2 }, moves: ['moon'], blocked: [{ nodeId: 'engine', reason: expect.stringContaining('need one more') }] });
    expect(healthOf(held.adventure)).toEqual([70, 70]);
    await p.call('post', `${path}/leave`);

    const later = await depart(p, 'stillwater', 'tally', team);
    expect(later.step.adventure.expedition!.gauge).toMatchObject({ value: 2 });
    await win(game, p, await bodyOf(later.move('moon')));
    const open = await bodyOf(later.move('tally'));
    expect(open.adventure.expedition).toMatchObject({ blocked: [], moves: ['terrace', 'glass', 'moon', 'crest', 'engine'], gauge: { value: 3, text: 'The door to the machine is open.' } });
    expect((await bodyOf(later.move('crest'))).battle).not.toBeNull();
  });
  it('do not ask twice on one expedition', async () => {
    const { p, move } = await setOut(game, 'stillwater', 'tally');
    await win(game, p, await bodyOf(move('moon')));
    await move('tally');
    const again = await bodyOf(move('moon'));
    expect(again).toMatchObject({ battle: null, result: null, adventure: { expedition: { inBattle: false, choices: [] } } });
  });
  it('show the beach only after the end', async () => {
    const { p } = await setOut(game, 'stillwater', 'tally', { cleared: ['engine'] });
    expect(JSON.stringify(await look(p))).not.toContain('Low Tide');
    const isFinished = async (player: typeof p) => (await player.call('get', '/player')).body.storyFinished;
    expect(await isFinished(p)).toBe(false);
    const after = await setOut(game, 'stillwater', 'tally', { cleared: ['bell', 'glass', 'moon', 'wave'], completed: true });
    expect(await isFinished(after.p)).toBe(true);
    expect(islandIn(await look(after.p), 'stillwater').tagline).toBe(findIsland('stillwater')!.aftermath);
    expect(nodeIn(await look(after.p), 'stillwater', 'lowtide')).toMatchObject({ kind: 'hidden', cleared: false });
    await win(game, after.p, await bodyOf(after.move('engine')));
    await after.move('lowtide');
    const sat = await bodyOf(after.choose('sit'));
    expect(sat.result!.balances).toEqual(getNode('stillwater', 'lowtide').first);
    expect(sat.adventure.expedition!.moves).toEqual(['kettle']);
  });
});
