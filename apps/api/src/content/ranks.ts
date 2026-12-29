import type { GrowthView, RankUpView, RungView } from '@hollowtide/contracts';
import { MAX_SKILL_RANK, RANK_BONUS, type SkillDef } from './skills.js';

export const boostAt = (rank: number) => 1 + (rank - 1) * RANK_BONUS;
const percent = (share: number) => `${Math.round(share * 100)}%`;

// What each rank costs. The last two need echoes of the family
export const RANK_PRICES: Record<number, { dust: number; echoes: number }> = { 2: { dust: 40, echoes: 0 }, 3: { dust: 120, echoes: 0 }, 4: { dust: 240, echoes: 2 }, 5: { dust: 400, echoes: 4 } };

export const rungsOf = (_skill: SkillDef, _rank: number): RungView[] => [];
export function growthOf(_skill: SkillDef, from: number, to: number): GrowthView[] {
  return [{ icon: 'special', label: 'Strength', from: percent(boostAt(from)), to: percent(boostAt(to)) }];
}
export function rankUpOf(skill: SkillDef, rank: number, cheaper = 0): RankUpView | null {
  if (rank >= MAX_SKILL_RANK) return null;
  const { dust, echoes } = RANK_PRICES[rank + 1]!;
  return { rank: rank + 1, dust: Math.round(dust * (1 - cheaper)), echoes, grows: growthOf(skill, rank, rank + 1), opens: null };
}
