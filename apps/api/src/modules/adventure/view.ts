import type { ExpeditionView, IslandNodeView, IslandView } from '@hollowtide/contracts';
import { BOSS_RULES } from '../../content/bosses.js';
import { findIsland, getNode, type Island, type IslandNode } from '../../content/islands.js';
import { quirkKind } from '../../content/quirks.js';
import { getSpecies, speciesNamed, spriteOf } from '../../content/species.js';
import { weatherKind } from '../../content/weather.js';
import type { CreatureRow, ExpeditionMember, ExpeditionRow } from '../../db/schema.js';
import { combined } from '../../economy/ledger.js';
import type { UnitSetup } from '../../engine/types.js';
import { guestElements, isNew } from '../../engine/welcome.js';
import { firstKeepsake } from './keepsakes.js';
import { knackView } from './knacks.js';
import { gaugeOf, isFound, neighbours, pathsFrom, tripOf, windOf, type Journey, type Progress } from './travel.js';

const islandHeader = ({ id, name, tagline, levels }: Island) => ({ id, name, tagline, levels });

export const lockedIslandView = (island: Island, lockedBy: Island): IslandView =>
  ({ ...islandHeader(island), travelRule: null, unlocked: false, lockedBy: lockedBy.name, nodes: [], camps: [], completed: false });

export function islandView(island: Island, progress: Progress, expedition: Journey | null, ahead: string[] = [], team: UnitSetup[] = []): IslandView {
  const { travel } = island;
  const near = new Set([expedition?.nodeId, ...neighbours(expedition ?? { islandId: island.id, nodeId: null }, progress).map(({ id }) => id), ...ahead]);
  const found = island.nodes.filter((node) => isFound(node, progress));
  // The written order would hint at the route
  const shown = travel?.kind === 'fog' ? found.toSorted((a, b) => a.id.localeCompare(b.id)) : found;
  const isKnown = ({ id }: IslandNode) => travel?.kind !== 'fog' || near.has(id) || progress.cleared.includes(id) || progress.revealed.includes(id);
  return {
    ...islandHeader(island), tagline: progress.completed ? island.aftermath : island.tagline, travelRule: travel ? { name: travel.name, text: travel.text } : null, unlocked: true, lockedBy: null, completed: progress.completed,
    camps: shown.filter((node) => node.kind === 'camp' && progress.cleared.includes(node.id)).map((node) => node.id),
    nodes: shown.map((node) => (isKnown(node) ? knownNode(island, node, progress, near.has(node.id), team) : foggedNode(node))),
  };
}

// Sends a position and nothing else
const foggedNode = ({ id, x, y }: IslandNode): IslandNodeView =>
  ({ id, name: 'In the fog', kind: 'unknown', x, y, level: null, exits: [], cleared: false, foes: null, bossRule: null, firstReward: null, weather: null, heat: null, story: [], bridges: [] });

function knownNode(island: Island, node: IslandNode, progress: Progress, isNear: boolean, team: UnitSetup[]): IslandNodeView {
  const { id, name, kind, x, y, fight, first } = node;
  const cleared = progress.cleared.includes(id);
  const exits = node.exits.filter((exit) => isFound(getNode(island.id, exit), progress));
  const story = cleared ? [...node.before, ...(node.after ?? [])] : isNear ? node.before : [];
  return {
    id, name, kind, x, y, cleared, exits,
    level: fight?.level ?? null, foes: fight ? { count: fight.foes.length, elements: fight.welcoming && isNew(team, fight.level) ? guestElements(team) : elementsOf(node), ...(fight.quirks && { quirks: fight.quirks.map(quirkKind) }) } : null,
    bossRule: fight?.boss ? { name: BOSS_RULES[fight.boss.rule].name, text: BOSS_RULES[fight.boss.rule].describe(1) } : null,
    firstReward: cleared || !(first || node.hidden) ? null : combined(first ?? {}, firstKeepsake(island.id, node)),
    weather: fight?.weather ? weatherKind(fight.weather) : null,
    heat: island.travel?.kind === 'heat' && kind !== 'camp' ? node.heat ?? 0 : null, story,
    bridges: exits.flatMap((to) => (node.bridges?.[to] ? [{ to, wind: node.bridges[to] }] : [])),
  };
}

const elementsOf = ({ fight }: IslandNode) =>
  [...new Set(fight!.foes.flatMap((foe) => ('species' in foe ? speciesNamed(foe.species).elements : foe.elements)))];

export function expeditionView(expedition: ExpeditionRow, progress: Progress, team: { member: ExpeditionMember; row: CreatureRow }[]): ExpeditionView {
  const { id, islandId, nodeId, resolved } = expedition;
  const node = nodeId === null ? null : getNode(islandId, nodeId);
  const paths = pathsFrom(expedition, progress);
  return {
    id, islandId, nodeId, inBattle: !resolved && Boolean(node?.fight),
    moves: paths.filter(({ barrier }) => barrier === null).map((path) => path.node.id),
    blocked: paths.flatMap((path) => (path.barrier === null ? [] : [{ nodeId: path.node.id, reason: path.barrier }])),
    wind: windOf(findIsland(islandId)!, tripOf(expedition)), gauge: gaugeOf(expedition, progress), knack: knackView(team, expedition, progress),
    choices: resolved ? [] : (node?.choices ?? []).map(({ id: choiceId, label, outcomes }) =>
      ({ id: choiceId, label, outcomes: outcomes.map(({ chance, hint }) => ({ chance, hint })) })),
    team: team.map(({ member, row }) => {
      const species = getSpecies(row.speciesId);
      return {
        creatureId: row.id, name: species.name, sprite: spriteOf(species), element: species.elements[0]!, role: species.role, level: row.level,
        health: Math.ceil(member.health * 100),
      };
    }),
  };
}
