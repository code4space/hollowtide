import { LADDER, SLEEPER_LADDER, WARDEN_LADDER, type Standing } from '../../content/almanac.js';
import type { Species } from '../../content/species.js';
import type { AlmanacPage, KnowledgeLevel } from '@hollowtide/contracts';

const ladderOf = ({ source }: Species) => (source === 'warden' ? WARDEN_LADDER : source === 'sleeper' ? SLEEPER_LADDER : LADDER);

// Floor is what an evolved creature had already opened
export function knowledgeOf(species: Species, standing: Standing, floor = 0): KnowledgeLevel {
  const ladder = ladderOf(species);
  let level = floor;
  while (ladder[level + 1]?.ways.some((way) => way.every(({ of, target }) => standing[of] >= target))) level += 1;
  return level as KnowledgeLevel;
}

export function knowledgeView(species: Species, standing: Standing, level: KnowledgeLevel): AlmanacPage['knowledge'] {
  const ladder = ladderOf(species);
  const next = ladder[level + 1];
  return {
    level, name: ladder[level]!.name,
    next: next ? { name: next.name, needs: next.ways.flat().map(({ text, of, target }) => ({ text, target, progress: Math.min(target, standing[of]) })) } : null,
  };
}
