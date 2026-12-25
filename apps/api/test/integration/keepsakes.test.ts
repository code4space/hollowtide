import { and, eq, like } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import type { AdventureStep, BattleRewards } from '@hollowtide/contracts';
import { getNode } from '../../src/content/islands.js';
import { expeditions, ledger } from '../../src/db/schema.js';
import { clearNode } from '../../src/modules/adventure/progress.js';
import { balancesOf, depart, look, nodeIn, openIsland, win, type Player } from './adventure-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());
afterEach(() => { vi.useRealTimers(); });

const DAY = 86_400_000;
const paid = async (p: Player) => (await game.db.select().from(ledger).where(and(eq(ledger.playerId, p.id), like(ledger.key, 'keepsake:%'))).orderBy(ledger.id)).map(({ key, resource, delta }) => [key, resource, delta]);

it('come from a Warden: the first win, then once a day', async () => {
  // Joining later keeps the login valid
  vi.setSystemTime(Date.now() + 5 * DAY);
  const p = await game.join();
  vi.useRealTimers();
  const ally = await game.give(p.id, 'Borealynx', { level: 60, star: 2 });
  await openIsland(game, p, 'drybell', { cleared: ['bellfoot'] });
  const beatWarden = async (): Promise<BattleRewards['balances']> => {
    const { move } = await depart(p, 'drybell', 'bellfoot', [ally.id]);
    return (await win(game, p, (await move('warden')).body as AdventureStep)).battle.rewards!.balances;
  };
  const { first, repeat } = getNode('drybell', 'warden');
  expect(nodeIn(await look(p), 'drybell', 'warden')!.firstReward).toEqual({ ...first, bell: 1 });
  expect(await beatWarden()).toEqual({ ...first, bell: 1 });
  expect(await beatWarden()).toEqual({ ...repeat, bell: 1 });
  expect(await beatWarden()).toEqual(repeat);
  expect((await balancesOf(p)).bell).toBe(2);

  vi.setSystemTime(Date.now() + DAY);
  expect(await beatWarden()).toEqual({ ...repeat, bell: 1 });
  expect(await beatWarden()).toEqual(repeat);
  expect((await balancesOf(p)).bell).toBe(3);
  expect(new Set((await paid(p)).map(([key]) => key)).size).toBe(3);
}, 60_000);

it('lie in the hidden place of an island, once', async () => {
  const p = await game.join();
  const [row] = await game.db.insert(expeditions).values({ playerId: p.id, islandId: 'drybell', team: [] }).returning();
  const clear = (nodeId: string) => game.db.transaction((tx) => clearNode(tx, row!, getNode('drybell', nodeId)));
  expect((await clear('stair')).balances.bell).toBe(1);
  expect((await clear('stair')).balances.bell).toBeUndefined();
  expect((await clear('landing')).balances.bell).toBeUndefined();
  expect(await paid(p)).toEqual([['keepsake:drybell:hidden', 'bell', 1]]);
});
