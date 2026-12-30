import type { Catalogue } from '@hollowtide/contracts/admin';
import type { Resource } from '@hollowtide/contracts';
import { RANKS, TOP_AFFINITY } from '../../content/affinity.js';
import { BOOK_IDS } from '../../content/books.js';
import { KEEPSAKE_IDS } from '../../content/economy.js';
import { JOURNEY } from '../../content/journey.js';
import { MILL_LEVELS } from '../../content/mill.js';
import { MAX_SKILL_RANK } from '../../content/skills.js';
import { SPECIES, spriteOf, youngest } from '../../content/species.js';
import { FOODS, GIFTS } from '../../content/treats.js';
import { LABELS, RESOURCES } from '../../economy/ledger.js';
import { LEVELS_PER_STAR, MAX_STAR } from '../../engine/stats.js';
import { ADMIN_ROLES, ROLES } from './permissions.js';

export const LIMITS: Catalogue['limits'] = {
  star: MAX_STAR, levelsPerStar: LEVELS_PER_STAR, rank: MAX_SKILL_RANK, affinity: TOP_AFFINITY, level: 200, millLevel: MILL_LEVELS.length, guide: JOURNEY.length, spire: 200, amount: 1_000_000,
};
const isIn = (ids: object | readonly string[], id: string) => (Array.isArray(ids) ? ids.includes(id) : id in ids);
const groupOf = (id: Resource): Catalogue['resources'][number]['group'] =>
  (isIn(KEEPSAKE_IDS, id) ? 'keepsakes' : isIn(FOODS, id) ? 'food' : isIn(GIFTS, id) ? 'gifts' : isIn(BOOK_IDS, id) ? 'books' : isIn(['dust', 'shard', 'amber'], id) ? 'currency' : 'searches');
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const CATALOGUE: Catalogue = {
  species: SPECIES.map((species) => ({
    id: species.id, name: species.name, sprite: spriteOf(species), tier: species.tier, role: species.role, elements: species.elements, family: youngest(species).id, stage: species.stage, from: species.source as 'wild' | 'branch' | 'mission',
  })),
  resources: RESOURCES.map((id) => ({ id, name: capital(LABELS[id]), group: groupOf(id) })),
  limits: LIMITS, bonds: RANKS.map(({ name, at }) => ({ name, at })), roles: ADMIN_ROLES.map((id) => ({ id, ...ROLES[id] })),
};
