import type { ExpeditionView, Wind } from '@hollowtide/contracts';
import { findIsland, getNode, ISLANDS, type Island, type IslandNode, type Outcome } from '../../content/islands.js';
import type { ExpeditionRow, IslandProgressRow, Travel } from '../../db/schema.js';

export type Journey = Pick<ExpeditionRow, 'islandId' | 'nodeId' | 'resolved' | 'travel'>;
export type Progress = Pick<IslandProgressRow, 'cleared' | 'revealed' | 'completed'>;
export interface Path { node: IslandNode; barrier: string | null }

export const tripOf = ({ travel }: Pick<ExpeditionRow, 'travel'>): Travel => travel;
export const hasWalked = (trip: Travel, nodeId: string) => trip.walked?.includes(nodeId) ?? false;
export const withWalked = (trip: Travel, nodeId: string): Travel => ({ ...trip, walked: [...new Set([...(trip.walked ?? []), nodeId])] });

export function lockedBy(island: Island, isDone: (islandId: string) => boolean): Island | null {
  const before = ISLANDS[ISLANDS.indexOf(island) - 1];
  return before && !isDone(before.id) ? before : null;
}

export const isFound = (node: IslandNode, { revealed, completed }: Progress) =>
  node.epilogue ? completed : !node.hidden || revealed.includes(node.id);

export function windOf({ travel }: Island, trip: Travel): Wind | null {
  return travel?.kind === 'wind' ? trip.wind ?? travel.start : null;
}
function sealsHeld(island: Island, { cleared }: Progress): number {
  return island.nodes.filter(({ id, kind }) => kind === 'seal' && cleared.includes(id)).length;
}

const NUMBERS = ['none', 'one', 'two', 'three', 'four'];
function barrierTo(island: Island, from: IslandNode | null, to: IslandNode, trip: Travel, progress: Progress): string | null {
  const wind = windOf(island, trip);
  const needed = from?.bridges?.[to.id];
  if (needed && needed !== wind) return `The bridge to ${to.name} only holds in ${needed === 'east' ? 'an east' : 'a west'} wind. The wind is ${wind} now.`;
  if (to.sealed && island.travel?.kind === 'seals') {
    const held = sealsHeld(island, progress);
    const missing = island.travel.needed - held;
    if (missing > 0) return `The door opens for ${NUMBERS[island.travel.needed]} seals. You hold ${NUMBERS[held]}, so you need ${NUMBERS[missing]} more.`;
  }
  return null;
}

// Places next to the traveller, settled or not
export function neighbours({ islandId, nodeId }: Pick<Journey, 'islandId' | 'nodeId'>, progress: Progress): IslandNode[] {
  const island = findIsland(islandId)!;
  const exits = nodeId === null ? [island.start] : getNode(islandId, nodeId).exits;
  return exits.map((id) => getNode(islandId, id)).filter((node) => isFound(node, progress));
}
export function pathsFrom(journey: Journey, progress: Progress): Path[] {
  if (!journey.resolved) return [];
  const island = findIsland(journey.islandId)!;
  const from = journey.nodeId === null ? null : getNode(island.id, journey.nodeId);
  return neighbours(journey, progress).map((node) => ({ node, barrier: barrierTo(island, from, node, tripOf(journey), progress) }));
}

function heatAfter(node: IslandNode, heat: number, max: number) {
  return node.kind === 'camp' ? 0 : Math.min(max, Math.max(0, heat + (node.heat ?? 0)));
}
// Burn is a share of max HP
export function arriveAt(island: Island, node: IslandNode, trip: Travel): { trip: Travel; burn: number } {
  if (island.travel?.kind !== 'heat') return { trip, burn: 0 };
  const { max, burn } = island.travel;
  const heat = heatAfter(node, trip.heat ?? 0, max);
  return { trip: { ...trip, heat }, burn: heat >= max ? burn : 0 };
}
export function afterOutcome(island: Island, trip: Travel, { heat = 0, wind }: Outcome): Travel {
  if (island.travel?.kind === 'heat') return { ...trip, heat: Math.min(island.travel.max, Math.max(0, (trip.heat ?? 0) + heat)) };
  return wind ? { ...trip, wind } : trip;
}

const percent = (share: number) => `${Math.round(share * 100)}%`;
const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`);

export function gaugeOf(journey: Journey, progress: Progress): ExpeditionView['gauge'] {
  const island = findIsland(journey.islandId)!;
  if (island.travel?.kind === 'heat') return heatGauge(island.travel, tripOf(journey).heat ?? 0, pathsFrom(journey, progress));
  if (island.travel?.kind !== 'seals') return null;
  const { needed } = island.travel;
  const held = sealsHeld(island, progress);
  const text = held >= needed ? 'The door to the machine is open.' : `You hold ${NUMBERS[held]} of the ${NUMBERS[needed]} seals the door needs.`;
  return { label: 'Seals', value: Math.min(held, needed), max: needed, text, danger: false };
}
function heatGauge({ max, burn }: { max: number; burn: number }, value: number, paths: Path[]): ExpeditionView['gauge'] {
  const danger = value >= max;
  const cost = `${percent(burn)} HP`;
  const ahead = paths.map(({ node }) => {
    const next = heatAfter(node, value, max);
    return node.kind === 'camp' ? `${node.name} clears it.` : `${node.name} ${signed(node.heat ?? 0)}${next >= max ? `, and it costs the team ${cost}` : ''}.`;
  });
  const now = danger ? `Too hot. Every step costs the team ${cost} until you cool down.` : `At ${max}, every step costs the team ${cost}.`;
  return { label: 'Heat', value, max, danger, text: [now, ...ahead].join(' ') };
}
