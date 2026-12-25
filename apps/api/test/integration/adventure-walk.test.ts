import { and, eq, like } from 'drizzle-orm';
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { AdventureStep, AdventureView, ExpeditionView } from '@hollowtide/contracts';
import { getNode, ISLANDS, type Island } from '../../src/content/islands.js';
import { counters, islandProgress, ledger } from '../../src/db/schema.js';
import { pick } from '../../src/engine/rng.js';
import { depart, islandIn, look, openIsland, win, type Player } from './adventure-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

const EXPEDITIONS = 40;
const luck = { rng: 7 };

// Prefers clues, then anything new
function chooseFor(island: Island, { nodeId, choices }: ExpeditionView): string {
  const options = getNode(island.id, nodeId!).choices!;
  return options.find(({ outcomes }) => outcomes.some(({ reveals }) => reveals))?.id ?? pick(luck, choices).id;
}
function nextPlace(view: AdventureView, island: Island): string {
  const { moves } = view.expedition!;
  const fresh = moves.filter((id) => !islandIn(view, island.id).nodes.find((node) => node.id === id)!.cleared);
  return pick(luck, fresh.length ? fresh : moves);
}

async function travel(p: Player, island: Island, team: string[]) {
  const { camps } = islandIn(await look(p), island.id);
  const { step, move, choose, path } = await depart(p, island.id, pick(luck, [null, ...camps]), team);
  let view = step.adventure;
  for (let steps = 0; view.expedition && steps < 60; steps++) {
    const { choices } = view.expedition;
    const response = await (choices.length ? choose(chooseFor(island, view.expedition)) : move(nextPlace(view, island)));
    // Bad luck at events can wear everybody out
    if (response.body.error?.code === 'no_team') break;
    expect(response.status, JSON.stringify(response.body)).toBe(200);
    const next: AdventureStep = response.body;
    if (next.battle) {
      // A Warden's rule can fell the tired before they strike
      await game.rig(next.battle.battle.id, (unit) => { if (unit.side === 0 && unit.hp > 0) unit.hp = unit.maxHp; });
      await win(game, p, next);
    }
    view = next.battle ? await look(p) : next.adventure;
  }
  if (view.expedition) await p.call('post', `${path}/leave`);
}

it.each(ISLANDS)('a bot finds and finishes every place on $name', async (island) => {
  const p = await game.join();
  const ally = await game.give(p.id, 'Borealynx', { level: 60, star: 2 });
  await openIsland(game, p, island.id);
  const clearedOn = async () => (await game.db.select().from(islandProgress).where(and(eq(islandProgress.playerId, p.id), eq(islandProgress.islandId, island.id))))[0]!;
  for (let trips = 0; (await clearedOn()).cleared.length < island.nodes.length; trips++) {
    if (trips === EXPEDITIONS) throw new Error(`Only reached ${(await clearedOn()).cleared.join()}`);
    await travel(p, island, [p.starterId, ally.id]);
  }
  expect((await clearedOn()).completed).toBe(true);

  const paid = await game.db.select().from(ledger).where(and(eq(ledger.playerId, p.id), like(ledger.key, `adventure:${island.id}:%:first`)));
  expect(paid).toHaveLength(island.nodes.reduce((sum, { first = {} }) => sum + Object.keys(first).length, 0));
  const secrets = await game.db.select().from(counters).where(and(eq(counters.playerId, p.id), eq(counters.key, 'secretsFound'), eq(counters.period, '')));
  expect(secrets[0]!.value).toBe(island.nodes.filter(({ hidden, epilogue }) => hidden || epilogue).length);
}, 120_000);
