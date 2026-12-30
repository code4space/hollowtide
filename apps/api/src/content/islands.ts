import type { Element, NodeKind, QuirkId, StoryLine, Tier, WeatherId, Wind } from '@hollowtide/contracts';
import type { Amounts } from '../economy/ledger.js';
import type { Grade } from '../engine/types.js';
import type { BossRuleId } from './bosses.js';
import type { IslandId } from './companions.js';
import { DRYBELL } from './islands/drybell.js';
import { KILN } from './islands/kiln.js';
import { LANTERNMIRE } from './islands/lanternmire.js';
import { STILLWATER } from './islands/stillwater.js';
import { VANE } from './islands/vane.js';

export type FoeSlot = { species: string } | { elements: Element[]; tiers: [Tier, Tier] };
export interface Fight {
  grade: Grade; level: number; strength: number; guard: number; skillRank: number; foes: FoeSlot[];
  boss?: { rule: BossRuleId; bulk: number; guard: number }; weather?: WeatherId; quirks?: QuirkId[];
  // Foes suit the team, as long as it is new
  welcoming?: true;
}
export interface Outcome {
  chance: number; hint: string; text: string; reward?: Amounts; health?: number; reveals?: string[]; heat?: number; wind?: Wind;
}
export interface Choice { id: string; label: string; outcomes: Outcome[] }
export interface IslandNode {
  id: string; name: string; kind: NodeKind; x: number; y: number; exits: string[];
  before: StoryLine[]; after?: StoryLine[];
  // Epilogues open once the island is finished
  hidden?: boolean; epilogue?: boolean;
  fight?: Fight; first?: Amounts; repeat?: Amounts; choices?: Choice[];
  lights?: string[]; heat?: number; bridges?: Record<string, Wind>; sealed?: boolean;
}
export type TravelRule = { name: string; text: string } & (
  | { kind: 'fog' }
  | { kind: 'heat'; max: number; burn: number }
  | { kind: 'wind'; start: Wind }
  | { kind: 'seals'; needed: number }
);
export interface Island { id: IslandId; name: string; tagline: string; aftermath: string; levels: [number, number]; start: string; travel?: TravelRule; nodes: IslandNode[] }

// Each island opens when the one before is finished
export const ISLANDS: Island[] = [DRYBELL, LANTERNMIRE, KILN, VANE, STILLWATER];
export const findIsland = (id: string) => ISLANDS.find((island) => island.id === id);
export function getNode(islandId: string, nodeId: string): IslandNode {
  const node = findIsland(islandId)?.nodes.find((candidate) => candidate.id === nodeId);
  if (!node) throw new Error(`Unknown node ${islandId}/${nodeId}`);
  return node;
}
