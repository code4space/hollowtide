import type { AffinityRank } from '@hollowtide/contracts';
import { AFFINITY, CLOSE, DEVOTED, FRIENDLY, rankOf, RANKS, SOULBOUND, type CareLog } from '../../content/affinity.js';
import { companionOf, type IslandId } from '../../content/companions.js';
import { getSpecies } from '../../content/species.js';
import type { Tx } from '../../db/client.js';
import type { CreatureRow } from '../../db/schema.js';
import { count, type Tally } from '../journal/counters.js';
import { errandStart, todaysCare, winPoints } from './view.js';

type Bonded = Pick<CreatureRow, 'speciesId' | 'affinity' | 'care' | 'memories'>;
export interface Growth { values: { affinity: number; care: CareLog }; gained: number; reached: AffinityRank | null }

// Its errand counts from the day it asks
export function grown(row: Bonded, points: number, care: CareLog = row.care): Growth {
  const affinity = row.affinity + points;
  const [before, after] = [rankOf(row.affinity), rankOf(affinity)];
  const asks = after >= DEVOTED && !care.errand;
  return {
    values: { affinity, care: asks ? { ...care, errand: errandStart({ care, memories: row.memories }, companionOf(getSpecies(row.speciesId))) } : care },
    gained: points, reached: after > before ? after : null,
  };
}

const RANK_TALLIES: [AffinityRank, keyof Tally][] = [[FRIENDLY, 'bondsFriendly'], [CLOSE, 'bondsClose'], [SOULBOUND, 'bondsSoulbound']];
export async function countRank(tx: Tx, playerId: string, before: number, after: number) {
  const passed = RANK_TALLIES.filter(([rank]) => rankOf(before) < rank && rankOf(after) >= rank);
  await count(tx, playerId, Object.fromEntries(passed.map(([, tally]) => [tally, 1])));
}

export function afterFight(row: Bonded, won: boolean, boost = 1, now = new Date()): Growth {
  const care = todaysCare(row.care, now);
  const wins = care.wins ?? 0;
  const points = won ? Math.round(winPoints(wins) * boost) : 0;
  return grown(row, points, { ...care, wins: wins + Number(won), fight: { at: now.getTime(), won } });
}

// Seeing its home again is worth something once
export function afterLanding(row: Bonded, island: IslandId): Growth {
  const visits = { ...row.care.visits, [island]: (row.care.visits?.[island] ?? 0) + 1 };
  const isHome = companionOf(getSpecies(row.speciesId)).home === island && !row.care.learned?.includes('home');
  return grown(row, isHome ? AFFINITY.home : 0, { ...row.care, visits, ...(isHome ? { learned: [...(row.care.learned ?? []), 'home' as const] } : {}) });
}
export const rankName = (rank: AffinityRank | null) => (rank === null ? null : RANKS[rank]!.name);
