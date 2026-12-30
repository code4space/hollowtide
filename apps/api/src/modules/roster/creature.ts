import type { CreatureView, SkillView } from '@hollowtide/contracts';
import { explain } from '../../content/facts.js';
import { rankOf } from '../../content/affinity.js';
import { starUpCost } from '../../content/economy.js';
import { masteryRank } from '../../content/mastery.js';
import { passiveGrowth, perksOf, ranksCheaperBy } from '../../content/perks.js';
import { rankUpOf, rungsOf, trained } from '../../content/ranks.js';
import { MAX_SKILL_RANK, passiveOf, RANK_BONUS, SIGNATURE_LEVEL, skillsFor } from '../../content/skills.js';
import { getSpecies, speciesView, youngest, type Species } from '../../content/species.js';
import { giftsOf } from '../../content/talents.js';
import { TEMPERAMENTS } from '../../content/temperaments.js';
import { traitOf } from '../../content/traits.js';
import type { CreatureRow } from '../../db/schema.js';
import { creatureStats, expToNext, levelCap, MAX_STAR, powerRating } from '../../engine/stats.js';
import { starRungsOf, starUpOf } from './stars.js';
import type { UnitSetup } from '../../engine/types.js';
import { bondBrief, lookOf } from '../bond/view.js';
import { ultimateView } from '../../engine/view.js';
import { evolutionViews, type Deeds } from './evolution.js';

// Same order as skillsFor
const RANK_FIELDS = ['roleSkillRank', 'elementSkillRank', 'signatureSkillRank'] as const;
export function rankFieldOf(species: Species, skillId: string) {
  const index = skillsFor(species).findIndex((skill) => skill.id === skillId);
  return RANK_FIELDS[index] ?? null;
}

export function creatureView(row: CreatureRow, deeds: Deeds): CreatureView {
  const species = getSpecies(row.speciesId);
  const stats = creatureStats(species, row.level, row.star, row.temperament);
  const cap = levelCap(row.star);
  const family = youngest(species).id;
  const marks = deeds.marks(family);
  const mastery = { family, rank: masteryRank(marks), echoes: marks.echoes };
  const cheaper = ranksCheaperBy(mastery.rank);
  const skills: SkillView[] = skillsFor(species).map((plain, i) => {
    const rank = row[RANK_FIELDS[i]!];
    const skill = trained(plain, rank);
    const signature = skill.slot === 'signature';
    const known = !signature || row.level >= SIGNATURE_LEVEL;
    const next = known ? rankUpOf(plain, rank, cheaper) : null;
    return {
      id: skill.id, name: skill.name, description: skill.description, cooldown: skill.cooldown, target: skill.target, anyone: skill.anyone, element: skill.element,
      slot: skill.slot, rankBonus: Math.round(RANK_BONUS * 100), grows: skill.grows, facts: explain(skill.effects), signature, rank, maxRank: MAX_SKILL_RANK, upgradeCost: next?.dust ?? null, next, rungs: rungsOf(plain, rank), unlocksAt: known ? null : SIGNATURE_LEVEL,
    };
  });
  const { gist, talents } = giftsOf(species);
  return {
    gist, talents, id: row.id, species: speciesView(species), level: row.level, exp: row.exp, levelCap: cap,
    expToNext: row.level < cap ? expToNext(row.level) : null,
    star: row.star, maxStar: MAX_STAR, starUpCost: row.star < MAX_STAR ? starUpCost(row.star) : null,
    starNext: starUpOf(row, species), starRungs: starRungsOf(row.star), origin: row.origin, mastery, awayUntil: deeds.away.get(row.id)?.toISOString() ?? null,
    temperament: { id: row.temperament, ...TEMPERAMENTS[row.temperament] },
    stats, power: powerRating(stats), skills, ultimate: ultimateView({ ...species, skills, perks: perksOf(row.star) }), passive: passiveOf(species.role, passiveGrowth(row.star, mastery.rank)), trait: traitOf(species),
    evolutions: evolutionViews(row, deeds), wins: row.memories.wins ?? 0, bond: bondBrief(row),
  };
}

export function battleSetup(row: CreatureRow): UnitSetup {
  const species = getSpecies(row.speciesId);
  return {
    creatureId: row.id, speciesId: species.id, name: species.name, level: row.level, role: species.role, elements: species.elements, tier: species.tier, kit: species.kit, grown: species.grown,
    stats: creatureStats(species, row.level, row.star, row.temperament),
    look: lookOf(row), rank: rankOf(row.affinity),
    skillRanks: Object.fromEntries(skillsFor(species).map((skill, i) => [skill.id, row[RANK_FIELDS[i]!]])),
  };
}
