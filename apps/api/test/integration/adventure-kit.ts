import type { AdventureStep, AdventureView, BattleStep, IslandNodeView, IslandView } from '@hollowtide/contracts';
import { ISLANDS } from '../../src/content/islands.js';
import { islandProgress } from '../../src/db/schema.js';
import type { Game } from './harness.js';

export type Player = Awaited<ReturnType<Game['join']>>;
export interface Saved { cleared?: string[]; revealed?: string[]; completed?: boolean }

export const islandIn = (view: AdventureView, id: string): IslandView => view.islands.find((island) => island.id === id)!;
export const nodeIn = (view: AdventureView, islandId: string, id: string): IslandNodeView | undefined => islandIn(view, islandId).nodes.find((node) => node.id === id);
export const look = async (p: Player): Promise<AdventureView> => (await p.call('get', '/adventure')).body;
export const balancesOf = async (p: Player) => (await p.call('get', '/player')).body.balances;

// Finishes every island before this one
export async function openIsland(game: Game, p: Player, islandId: string, saved: Saved = {}) {
  const before = ISLANDS.slice(0, ISLANDS.findIndex(({ id }) => id === islandId)).map(({ id }) => ({ playerId: p.id, islandId: id, cleared: [], revealed: [], completed: true }));
  await game.db.insert(islandProgress).values([...before, { playerId: p.id, islandId, cleared: [], revealed: [], completed: false, ...saved }]);
}

export async function setOut(game: Game, islandId: string, campId: string | null = null, saved: Saved = {}, lead = 'Yaklet') {
  const p = await game.join();
  // An affectionate lead changes nothing on the road
  p.starterId = (await game.give(p.id, lead)).id;
  // Fast foes strike before the rig
  const ally = await game.give(p.id, 'Borealynx', { level: 60, star: 2 });
  await openIsland(game, p, islandId, { ...saved, cleared: [...(campId ? [campId] : []), ...(saved.cleared ?? [])] });
  return { p, ally, ...(await depart(p, islandId, campId, [p.starterId, ally.id])) };
}
export async function depart(p: Player, islandId: string, campId: string | null, creatureIds: string[]) {
  const response = await p.call('post', '/adventure/expeditions', { islandId, campId, creatureIds });
  if (response.status !== 201) throw new Error(`Could not set out: ${JSON.stringify(response.body)}`);
  const step: AdventureStep = response.body;
  const path = `/adventure/expeditions/${step.adventure.expedition!.id}`;
  return {
    step, path, move: (nodeId: string) => p.call('post', `${path}/move`, { nodeId }), choose: (choiceId: string) => p.call('post', `${path}/choose`, { choiceId }),
  };
}

export async function win(game: Game, p: Player, step: AdventureStep): Promise<BattleStep> {
  const { battle } = step.battle!;
  await game.rig(battle.id, (unit) => {
    if (unit.side === 1) Object.assign(unit, { hp: 1, maxHp: 1, barrier: 0, atk: 1, def: 1 });
    // Thorns would return a heavier blow
    else Object.assign(unit, { atk: 50, def: 9999 });
  });
  const end = await game.playOut(p, battle);
  if (end.battle.winner !== 0) throw new Error('The rigged battle was lost');
  return end;
}
export const healthOf = (view: AdventureView) => view.expedition!.team.map((member) => member.health);
