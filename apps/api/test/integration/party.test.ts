import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { GachaState, ThrowResult, VisitorsPage } from '@hollowtide/contracts';
import { PARTY_SIZE, RARE_GUARANTEE, RARE_TIER, WELCOME } from '../../src/content/economy.js';
import { getSpecies } from '../../src/content/species.js';
import { ledger, players } from '../../src/db/schema.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());
afterEach(() => { game.dice.next = null; });

type Player = Awaited<ReturnType<Game['join']>>;
const party = async (p: Player, currentEncounterId: string | null = null) => p.call('post', '/gacha/draw', { currentEncounterId, party: true });
const offer = async (p: Player, encounterId: string, charm: string): Promise<ThrowResult> => (await p.call('post', '/gacha/throw', { encounterId, charm })).body;
const visitors = async (p: Player, page = 1): Promise<VisitorsPage> => (await p.call('get', `/gacha/visitors?page=${page}`)).body;

describe('a party', () => {
  it('is paid and counted like single draws', async () => {
    const p = await game.join();
    const state: GachaState = (await party(p)).body;
    expect(state.guests).toHaveLength(PARTY_SIZE);
    expect(state.encounter).toEqual(state.guests[0]);
    expect(state.balances.draw).toBe(WELCOME.draw! - PARTY_SIZE);
    const paid = await game.db.select().from(ledger).where(eq(ledger.playerId, p.id));
    expect(paid.filter(({ source }) => source === 'draw').map(({ delta }) => delta)).toEqual(Array(PARTY_SIZE).fill(-1));
    const lastRare = state.guests.map(({ species }) => species.tier >= RARE_TIER).lastIndexOf(true);
    expect(state.pity.drawsSinceRare).toBe(lastRare < 0 ? PARTY_SIZE : PARTY_SIZE - 1 - lastRare);
    expect((await p.call('get', '/gacha')).body).toEqual(state);
  });
  it('keeps the guarantee inside the party', async () => {
    const p = await game.join();
    await game.db.update(players).set({ drawsSinceRare: RARE_GUARANTEE - 3 }).where(eq(players.id, p.id));
    game.dice.next = 0;
    const { guests, pity }: GachaState = (await party(p)).body;
    expect(guests.map(({ species }) => species.tier)).toEqual([1, 1, RARE_TIER, 1, 1]);
    expect(pity.drawsSinceRare).toBe(2);
  });
  it('waits together until each has an answer', async () => {
    const p = await game.join();
    const { guests }: GachaState = (await party(p)).body;
    game.dice.next = 0.999999;
    const refused = await offer(p, guests[3]!.id, 'reed');
    expect(refused.state.guests.map(({ id, failedThrows }) => [id, failedThrows])).toEqual(guests.map(({ id }, i) => [id, i === 3 ? 1 : 0]));
    game.dice.next = 0;
    const joined = await offer(p, guests[1]!.id, 'reed');
    expect(joined.caught).toBe(true);
    expect(joined.state.guests.map(({ id }) => id)).toEqual(guests.filter((_, i) => i !== 1).map(({ id }) => id));
    expect((await p.call('post', '/gacha/throw', { encounterId: guests[1]!.id, charm: 'reed' })).status).toBe(409);

    game.dice.next = null;
    const next: GachaState = (await p.call('post', '/gacha/draw', { currentEncounterId: guests[0]!.id })).body;
    expect(next.guests).toHaveLength(1);
    expect((await p.call('post', '/gacha/throw', { encounterId: guests[4]!.id, charm: 'reed' })).status).toBe(409);
  });
  it('takes one charm for one look at the guest', async () => {
    const p = await game.join();
    const { encounter }: GachaState = (await p.call('post', '/gacha/draw', { currentEncounterId: null })).body;
    const body = { encounterId: encounter!.id, charm: 'reed', failedThrows: 0 };
    game.dice.next = 0.999999;
    const answers = await Promise.all([p.call('post', '/gacha/throw', body), p.call('post', '/gacha/throw', body)]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
    const { balances, encounter: now }: GachaState = (await p.call('get', '/gacha')).body;
    expect([balances.reed, now!.failedThrows]).toEqual([WELCOME.reed! - 1, 1]);
  });
  it('spends nothing when the draws do not reach', async () => {
    const p = await game.join();
    await game.stock(p.id, { draw: PARTY_SIZE - 1 - WELCOME.draw! });
    const answer = await party(p);
    expect([answer.status, answer.body.error.code]).toEqual([422, 'not_enough']);
    expect((await p.call('get', '/gacha')).body).toMatchObject({ guests: [], balances: { draw: PARTY_SIZE - 1 }, pity: { drawsSinceRare: 0 } });
  });
  it('is called once when it is sent in parallel', async () => {
    const p = await game.join();
    const answers = await Promise.all(Array.from({ length: 4 }, () => party(p)));
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409, 409, 409]);
    expect((await p.call('get', '/gacha')).body.balances.draw).toBe(WELCOME.draw! - PARTY_SIZE);
  });
});

describe('a guest', () => {
  it('is new once, then known, then crew', async () => {
    const p = await game.join();
    game.dice.next = 0.999;
    const first: GachaState = (await p.call('post', '/gacha/draw', { currentEncounterId: null })).body;
    expect(first.encounter).toMatchObject({ meeting: 'new', epithet: expect.any(String), rumour: expect.any(String) });
    // Coming back to the page changes nothing
    expect((await p.call('get', '/gacha')).body.encounter.meeting).toBe('new');
    const again: GachaState = (await p.call('post', '/gacha/draw', { currentEncounterId: first.encounter!.id })).body;
    expect(again.encounter).toMatchObject({ species: first.encounter!.species, meeting: 'known' });
    await game.give(p.id, getSpecies(first.encounter!.species.id).name);
    expect((await p.call('get', '/gacha')).body.encounter.meeting).toBe('crew');
  });
});

describe('the visitors', () => {
  it('are remembered with how it ended, newest first', async () => {
    const [p, other] = [await game.join(), await game.join()];
    const { encounter }: GachaState = (await p.call('post', '/gacha/draw', { currentEncounterId: null })).body;
    const { guests }: GachaState = (await party(p, encounter!.id)).body;
    game.dice.next = 0;
    await offer(p, guests[4]!.id, 'shell');
    const { visitors: rows, tally, ...counts } = await visitors(p);
    expect(rows.map(({ id }) => id)).toEqual([...guests.map(({ id }) => id).reverse(), encounter!.id]);
    expect(rows.map(({ fate }) => fate)).toEqual(['joined', 'here', 'here', 'here', 'here', 'left']);
    expect(counts).toEqual({ total: 6, page: 1, pageCount: 1 });
    expect([tally.reduce((sum, { met }) => sum + met, 0), tally.reduce((sum, { joined }) => sum + joined, 0)]).toEqual([6, 1]);
    expect(await visitors(other)).toMatchObject({ visitors: [], total: 0 });
    expect((await p.call('get', '/gacha/visitors?page=0')).status).toBe(400);
  });
  it('come in pages', async () => {
    const p = await game.join();
    await game.stock(p.id, { draw: 40 });
    let first: string | null = null;
    for (let i = 0; i < 7; i++) first = ((await party(p, first)).body as GachaState).guests[0]!.id;
    const [one, two] = [await visitors(p), await visitors(p, 2)];
    expect([one.visitors.length, two.visitors.length, one.pageCount]).toEqual([30, 5, 2]);
    expect(new Set([...one.visitors, ...two.visitors].map(({ id }) => id)).size).toBe(35);
  });
});
