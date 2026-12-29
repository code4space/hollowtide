import type { GrowthView, RankUpView, RungView } from '@hollowtide/contracts';
import type { Skill, SkillEffect } from './effects.js';
import { MASTERIES } from './masteries.js';
import { measuresOf } from './measures.js';
import { MAX_SKILL_RANK, RANK_BONUS, type SkillDef } from './skills.js';
import { retold, strengthened } from './strength.js';
import { touchOf } from './touches.js';

export const TOUCH_AT = 3;
export const MASTERY_FROM = 5;
export const boostAt = (rank: number) => 1 + (rank - 1) * RANK_BONUS;

// What each rank costs. The last two need echoes of the family
export const RANK_PRICES: Record<number, { dust: number; echoes: number }> = { 2: { dust: 40, echoes: 0 }, 3: { dust: 120, echoes: 0 }, 4: { dust: 240, echoes: 2 }, 5: { dust: 400, echoes: 4 } };
export function rankPrice(rank: number, cheaper = 0): { dust: number; echoes: number } {
  const { dust, echoes } = RANK_PRICES[rank]!;
  return { dust: Math.round(dust * (1 - cheaper)), echoes };
}

// The same gift twice is one bigger gift
function merged(effects: SkillEffect[], extra: SkillEffect): SkillEffect[] {
  const at = effects.findIndex((effect) => effect.kind === extra.kind && (!('to' in effect) || !('to' in extra) || effect.to === extra.to));
  const old = effects[at];
  const sum = !old ? null
    : (old.kind === 'momentum' || old.kind === 'sap') && old.kind === extra.kind ? { ...old, amount: old.amount + extra.amount }
      : old.kind === 'mend' && extra.kind === 'mend' ? { ...old, guard: old.guard + extra.guard }
        : old.kind === 'heal' && extra.kind === 'heal' ? { ...old, share: old.share + extra.share } : null;
  return sum ? effects.with(at, sum) : [...effects, extra];
}

function train<S extends Skill>(skill: S, rank: number): S {
  let effects = strengthened(skill.effects, boostAt(rank));
  let sooner = 0;
  const [touch, mastery] = [rank >= TOUCH_AT ? touchOf(skill) : null, rank >= MASTERY_FROM ? MASTERIES[skill.id] : undefined];
  if (touch) {
    const gift = touch.adds({ ...skill, effects });
    effects = gift.effects ?? effects;
    sooner += gift.sooner ?? 0;
  }
  if (mastery) {
    effects = [...mastery.change?.(effects) ?? effects, ...mastery.add ?? []];
    sooner += mastery.sooner ?? 0;
  }
  effects = effects.reduce(merged, []);
  const words = retold(skill.description, skill.effects, effects);
  return { ...skill, effects, cooldown: Math.max(0, skill.cooldown - sooner), description: mastery ? `${words}. ${mastery.text}` : words };
}

const known = new WeakMap<Skill, Map<string, Skill>>();
function once<S extends Skill>(skill: S, key: string, make: () => S): S {
  const kept = known.get(skill) ?? new Map<string, Skill>();
  known.set(skill, kept);
  const old = kept.get(key) as S | undefined;
  if (old) return old;
  const made = make();
  kept.set(key, made);
  return made;
}
// An ability as it is at a rank. Battle, AI, forecast and cards all read this one
export const trained = <S extends Skill>(skill: S, rank: number): S => (rank <= 1 ? skill : once(skill, `rank ${rank}`, () => train(skill, rank)));
// An ultimate has no ranks, only strength
export const strengthenedSkill = <S extends Skill>(skill: S, by: number): S => (by === 1 ? skill : once(skill, `by ${by.toFixed(4)}`, () => {
  const effects: SkillEffect[] = strengthened(skill.effects, by);
  return { ...skill, effects, description: retold(skill.description, skill.effects, effects) };
}));

export function rungsOf(skill: SkillDef, rank: number): RungView[] {
  const { name, text } = touchOf(skill);
  const mastery = MASTERIES[skill.id];
  return [
    { rank: TOUCH_AT, name, text, reached: rank >= TOUCH_AT },
    ...(mastery ? [{ rank: MASTERY_FROM, name: mastery.name, text: mastery.text, reached: rank >= MASTERY_FROM }] : []),
  ];
}

const NOTHING = 'none';
// Every number that changes, the new ones last
export function growthOf(skill: SkillDef, from: number, to: number): GrowthView[] {
  const [before, after] = [measuresOf(trained(skill, from)), measuresOf(trained(skill, to))];
  return after.map(({ icon, label, value }) => ({ icon, label, from: before.find((old) => old.label === label)?.value ?? NOTHING, to: value })).filter((each) => each.from !== each.to);
}
export function rankUpOf(skill: SkillDef, rank: number, cheaper = 0): RankUpView | null {
  if (rank >= MAX_SKILL_RANK) return null;
  const next = rank + 1;
  const opened = rungsOf(skill, next).find((rung) => rung.rank === next);
  return { rank: next, ...rankPrice(next, cheaper), grows: growthOf(skill, rank, next), opens: opened ? { name: opened.name, text: opened.text } : null };
}
