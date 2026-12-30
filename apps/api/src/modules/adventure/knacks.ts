import type { NatureId } from '@hollowtide/contracts';
import { natureOf } from '../../content/companions.js';
import { getNode, type IslandNode, type Outcome } from '../../content/islands.js';
import { NATURES } from '../../content/natures.js';
import { getSpecies } from '../../content/species.js';
import { FOOD_IDS } from '../../content/treats.js';
import type { ExpeditionRow, Travel } from '../../db/schema.js';
import type { Amounts } from '../../economy/ledger.js';
import type { UnitSetup } from '../../engine/types.js';
import type { Random } from '../gacha/odds.js';
import type { Companion } from '../journey/team.js';
import { isFound, neighbours, tripOf, type Progress } from './travel.js';

export const QUIET_HEAL = 0.06;
const FULL_GUARD = 3;

// Whoever walks in front, awake
export function leadOf(team: Companion[]): NatureId | null {
  const lead = team.find(({ member }) => member.health > 0);
  return lead ? natureOf(getSpecies(lead.row.speciesId)) : null;
}

export const softened = (lead: NatureId | null, change: number) => (lead === 'protective' && change < 0 ? change / 2 : change);
export const quietHeal = (lead: NatureId | null, node: IslandNode) => (lead === 'sleepy' && !node.fight ? QUIET_HEAL : 0);
export const pocketed = (lead: NatureId | null, found: Amounts, random: Random): Amounts =>
  (lead === 'mischievous' && Object.keys(found).length ? { [FOOD_IDS[Math.floor(random() * FOOD_IDS.length)]!]: 1 } : {});

// These two happen once on each expedition
const isBad = ({ reward, health = 0, heat = 0 }: Outcome) => !reward && (health < 0 || heat > 0);
export const playsAgain = (lead: NatureId | null, trip: Travel, outcome: Outcome) => lead === 'playful' && !trip.knackSpent && isBad(outcome);
export const sneaksUp = (lead: NatureId | null, trip: Travel, { fight }: IslandNode) => lead === 'shy' && !trip.knackSpent && fight?.grade === 'wild';
export const offGuard = (foes: UnitSetup[]): UnitSetup[] => foes.map((foe) => ({ ...foe, maxGuard: Math.max(1, (foe.maxGuard ?? FULL_GUARD) - 1) }));
export const spent = (trip: Travel): Travel => ({ ...trip, knackSpent: true });

const nameOf = (nature: NatureId) => NATURES[nature].knack.name;
export const knackLine = (nature: NatureId, text: string) => `${nameOf(nature)}: ${text}`;

const SCENT = 'It has stopped, and it is pointing at something that is not on the chart.';
function scentOf(expedition: ExpeditionRow, progress: Progress): string | null {
  if (expedition.nodeId === null) return null;
  const { exits } = getNode(expedition.islandId, expedition.nodeId);
  return exits.some((id) => !isFound(getNode(expedition.islandId, id), progress)) ? SCENT : null;
}
// A curious one sees one place further
export const seenAhead = (lead: NatureId | null, expedition: ExpeditionRow, progress: Progress): string[] =>
  (lead === 'curious' ? neighbours(expedition, progress).flatMap(({ id: nodeId }) => neighbours({ islandId: expedition.islandId, nodeId }, progress).map(({ id }) => id)) : []);

const ONCE: NatureId[] = ['playful', 'shy'];
export function knackView(team: Companion[], expedition: ExpeditionRow, progress: Progress) {
  const nature = leadOf(team);
  if (!nature) return null;
  const { name, text } = NATURES[nature].knack;
  return { nature, name, text, spent: ONCE.includes(nature) && Boolean(tripOf(expedition).knackSpent), hint: nature === 'curious' ? scentOf(expedition, progress) : null };
}
