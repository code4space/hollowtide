import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { AdventureStep } from '@hollowtide/contracts';
import { battles, expeditions, sessions } from '../../src/db/schema.js';
import { tidy } from '../../src/db/tidy.js';
import { setOut } from './adventure-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

const HOUR = 3_600_000;
const later = (hours: number) => new Date(Date.now() + hours * HOUR);

it('clears finished fights and journeys after an hour, and keeps open ones', async () => {
  const lost = await setOut(game, 'drybell');
  const open = await setOut(game, 'drybell');
  const fight = async ({ move }: typeof lost) => ((await move('landing')).body as AdventureStep).battle!.battle.id;
  const [over, running] = [await fight(lost), await fight(open)];
  await lost.p.call('post', `/battles/${over}/forfeit`);
  const kept = async () => ({ fights: (await game.db.select().from(battles)).map(({ id }) => id), journeys: (await game.db.select().from(expeditions)).length });

  await tidy(game.db);
  expect(await kept()).toMatchObject({ fights: expect.arrayContaining([over, running]), journeys: 2 });
  await tidy(game.db, later(2));
  expect(await kept()).toEqual({ fights: [running], journeys: 1 });
});

it('clears sessions only once they have expired', async () => {
  const { id } = await game.join();
  const mine = () => game.db.select().from(sessions).where(eq(sessions.playerId, id));
  await tidy(game.db);
  expect(await mine()).toHaveLength(1);
  await tidy(game.db, later(24 * 400));
  expect(await mine()).toHaveLength(0);
});
