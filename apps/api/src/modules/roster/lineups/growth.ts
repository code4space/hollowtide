import type { UpgradeView } from '@hollowtide/contracts';
import { pathsOf } from '../../../content/evolutions.js';
import { MAX_SKILL_RANK, skillsFor } from '../../../content/skills.js';
import { getSpecies } from '../../../content/species.js';
import type { CreatureRow } from '../../../db/schema.js';
import { creatureStats, levelCap, MAX_STAR, powerRating } from '../../../engine/stats.js';
import { rankFieldOf } from '../creature.js';
import { stepsOf, stepText, type Deeds } from '../evolution.js';
import { scouted, type Scouted } from '../scout.js';
import type { Crew } from './choose.js';
import { candidate, type Candidate } from './shape.js';

// Somebody as it could be, and what is still to do
export interface Growth { from: Scouted; grown: Candidate; needs: NonNullable<UpgradeView['needs']>; kind: 'level' | 'evolution' | 'rank' }

const BEHIND = 3;
const LOOKED_AT = 20;
function starFor(level: number, star: number) {
  while (levelCap(star) < level && star < MAX_STAR) star += 1;
  return star;
}
function levelled(row: CreatureRow, target: number): { row: CreatureRow; needs: string } | null {
  const star = starFor(target, row.star);
  const level = Math.min(target, levelCap(star));
  if (level - row.level < BEHIND) return null;
  return { row: { ...row, level, star }, needs: `${star > row.star ? `Reach ${star} stars, then level` : 'Reach level'} ${level} (now ${row.level})` };
}
// Forms nobody has met stay a secret
function evolved(row: CreatureRow, deeds: Deeds): { row: CreatureRow; needs: string }[] {
  return pathsOf(row.speciesId).flatMap((path) => {
    if (!deeds.met.has(path.to.id)) return [];
    const missing = stepsOf(path, row, deeds).filter(({ met }) => !met);
    const level = Math.max(row.level, ...path.needs.flatMap(({ kind, target }) => (kind === 'level' ? [target] : [])));
    const told = missing.map((step) => `${stepText(step).replace(/\.$/, '')}${step.need.kind === 'level' ? ` (now ${row.level})` : ''}`).join(', ');
    return [{ row: { ...row, speciesId: path.to.id, level }, needs: missing.length ? told : `Ready to become ${path.to.name}` }];
  });
}
const liftedPower = ({ row }: Scouted, level: number) => powerRating(creatureStats(getSpecies(row.speciesId), level, row.star, row.temperament));

// Whoever would be worth it, once it has caught up or changed
export function growthsOf(free: Scouted[], { scale, foes }: Pick<Crew, 'scale' | 'foes'>, deeds: Deeds): Growth[] {
  const as = (row: CreatureRow) => candidate(scouted(row), scale.read, foes);
  const promising = [...free].sort((a, b) => liftedPower(b, scale.level) - liftedPower(a, scale.level)).slice(0, LOOKED_AT);
  return promising.flatMap((from): Growth[] => {
    const next = levelled(from.row, scale.level);
    return [
      ...(next ? [{ from, grown: as(next.row), needs: next.needs, kind: 'level' as const }] : []),
      ...evolved(from.row, deeds).map(({ row, needs }) => ({ from, grown: as(row), needs, kind: 'evolution' as const })),
    ];
  });
}

// One more rank for the ability that matters here
export function trained(from: Scouted, move: string, { scale, foes }: Pick<Crew, 'scale' | 'foes'>): Growth | null {
  const species = getSpecies(from.row.speciesId);
  const skill = skillsFor(species).find(({ name }) => name === move);
  const field = skill && rankFieldOf(species, skill.id);
  if (!field || from.row[field] >= MAX_SKILL_RANK) return null;
  const row = { ...from.row, [field]: from.row[field] + 1 };
  return { from, grown: candidate(scouted(row), scale.read, foes), needs: `Raise ${move} to rank ${row[field]}`, kind: 'rank' };
}
