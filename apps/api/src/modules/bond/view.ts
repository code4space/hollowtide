import type { BondBrief, BondStep, CompanionView, CreatureView, ErrandView, Look, SceneView, Tastes, WishView } from '@hollowtide/contracts';
import { AFFINITY, CLOSE, CURIOUS, DEVOTED, FRIENDLY, RANKS, rankOf, SOULBOUND, WISH_HINTS, type CareLog } from '../../content/affinity.js';
import { companionOf, type Companion } from '../../content/companions.js';
import { findIsland } from '../../content/islands.js';
import { MOODS, NATURES } from '../../content/natures.js';
import { getSpecies } from '../../content/species.js';
import type { CreatureRow } from '../../db/schema.js';
import { dayOf } from '../journal/calendar.js';
import { moodOf, wishesOf } from './mood.js';

type Bonded = Pick<CreatureRow, 'id' | 'speciesId' | 'affinity' | 'care' | 'look' | 'memories'>;
const companionFor = ({ speciesId }: Bonded) => companionOf(getSpecies(speciesId));

// Which rank opens each look
export const LOOK_OPENS: Record<keyof Look, number> = { accessory: CLOSE, voice: DEVOTED, skin: SOULBOUND };
export function lookOf({ affinity, look }: Pick<Bonded, 'affinity' | 'look'>): Look {
  const wears = (part: keyof Look, unless: boolean) => rankOf(affinity) >= LOOK_OPENS[part] && (look[part] ?? unless);
  return { accessory: wears('accessory', true), voice: wears('voice', false), skin: wears('skin', true) };
}

export function bondBrief(row: Bonded, now = new Date()): BondBrief {
  const companion = companionFor(row);
  const rank = rankOf(row.affinity);
  return {
    affinity: row.affinity, rank, rankName: RANKS[rank]!.name, from: RANKS[rank]!.at, next: RANKS[rank + 1]?.at ?? null,
    nature: companion.nature, mood: moodOf(row, companion, now), look: lookOf(row),
  };
}

// Yesterday's acts say nothing about today
export function todaysCare(care: CareLog, now = new Date()): CareLog {
  const { id: day } = dayOf(now);
  return care.day === day ? care : { ...care, day, today: [], granted: [], wins: 0 };
}

export function tastesOf({ affinity, care }: Pick<Bonded, 'affinity' | 'care'>, companion: Companion): Tastes {
  const knows = (taste: keyof Tastes) => care.learned?.includes(taste) ?? false;
  return {
    food: knows('food') || rankOf(affinity) >= CURIOUS ? companion.food : null, gift: knows('gift') ? companion.gift : null,
    loves: knows('loves') ? companion.loves : null, dislikes: knows('dislikes') ? companion.dislikes : null,
    home: knows('home') ? findIsland(companion.home)!.name : null,
  };
}

export const bondStep = (rank: number, affinity: number, companion: Companion): BondStep => {
  const { name, at, gifts } = RANKS[rank]!;
  return { rank: rank as BondStep['rank'], name, at, reached: affinity >= at, gifts: gifts(companion) };
};

const SCENE_RANKS = [CLOSE, SOULBOUND] as const;
export const sceneId = (index: number) => ['first', 'last'][index]!;
export function sceneViews({ affinity, care }: Pick<Bonded, 'affinity' | 'care'>, { scenes }: Companion): SceneView[] {
  return scenes.map(({ title, lines }, i) => {
    const opensAt = SCENE_RANKS[i]!;
    const id = sceneId(i);
    return { id, title, opensAt, seen: care.scenes?.includes(id) ?? false, lines: rankOf(affinity) >= opensAt ? lines : null };
  });
}

function measured({ care, memories }: Pick<Bonded, 'care' | 'memories'>, { errand: { need } }: Companion): number {
  if ('memory' in need) return memories[need.memory] ?? 0;
  if ('visit' in need) return care.visits?.[need.visit] ?? 0;
  return care.days?.[need.care] ?? 0;
}
export const errandStart = (row: Pick<Bonded, 'care' | 'memories'>, companion: Companion): CareLog['errand'] => ({ from: measured(row, companion) });
export function errandView(row: Pick<Bonded, 'care' | 'memories'>, companion: Companion): ErrandView | null {
  const { errand } = row.care;
  if (!errand) return null;
  const { title, text, done, need } = companion.errand;
  const { target } = need;
  const progress = errand.done ? target : Math.min(target, measured(row, companion) - errand.from);
  return { title, text: errand.done ? done : text, progress, target, state: errand.done ? 'done' : progress >= target ? 'ready' : 'active', daily: 'care' in need };
}

const TALK_OPENS: number[] = [0, CURIOUS, CLOSE, SOULBOUND];
export const talkOf = (affinity: number, { talk }: Companion) => talk[TALK_OPENS.findLastIndex((rank) => rankOf(affinity) >= rank)]!;

export function companionView(row: Bonded, creature: CreatureView, { wishing, now = new Date() }: { wishing: boolean; now?: Date }): CompanionView {
  const companion = companionFor(row);
  const { name, text, knack } = NATURES[companion.nature];
  const day = dayOf(now);
  const care = todaysCare(row.care, now);
  const wishes: WishView[] = wishing ? wishesOf(row.id, companion, day).map((act) => ({ act, hint: WISH_HINTS[act], granted: care.granted!.includes(act) })) : [];
  return {
    creature, nature: { name, text, knack: `${knack.name}: ${knack.text}` }, moodText: MOODS[creature.bond.mood].text, says: talkOf(row.affinity, companion),
    tastes: tastesOf(row, companion), wishes, wishesEndAt: day.endsAt, spent: care.today!,
    ladder: RANKS.map((_, rank) => bondStep(rank, row.affinity, companion)), scenes: sceneViews(row, companion), errand: errandView(row, companion),
    emote: rankOf(row.affinity) >= FRIENDLY ? companion.emote.name : null,
  };
}

export const winPoints = (winsToday: number) => (winsToday < AFFINITY.fullWins ? AFFINITY.win : winsToday < AFFINITY.winsCounted ? AFFINITY.laterWin : 0);
