import type { AffinityRank } from '@hollowtide/contracts';
import { AFFINITY, CLOSE, DEVOTED, FRIENDLY, rankOf, RANKS, SOULBOUND, type CareLog } from '../../content/affinity.js';
import { companionOf, type IslandId } from '../../content/companions.js';
import { ECHOES } from '../../content/mastery.js';
import { getSpecies, youngest } from '../../content/species.js';
import type { Tx } from '../../db/client.js';
import type { CreatureRow } from '../../db/schema.js';
import { count, type Tally } from '../journal/counters.js';
import { gainEchoes } from '../roster/mastery.js';
import { errandStart, todaysCare, winPoints } from './view.js';

type Bonded = Pick<CreatureRow, 'speciesId' | 'affinity' | 'care' | 'memories'>;
export interface Growth { values: { affinity: number; care: CareLog }; gained: number; reached: AffinityRank | null; echoes: number }

// Its errand counts from the day it asks
export function grown(row: Bonded, points: number, care: CareLog = row.care): Growth {
  const affinity = row.affinity + points;
  const [before, after] = [rankOf(row.affinity), rankOf(affinity)];
  const asks = after >= DEVOTED && !care.errand;
  // Also for ranks from before echoes were heard
  const unheard = Math.max(0, after - (care.echoed ?? 0));
  const heard = unheard ? { ...care, echoed: after } : care;
  return {
    values: { affinity, care: asks ? { ...heard, errand: errandStart({ care, memories: row.memories }, companionOf(getSpecies(row.speciesId))) } : heard },
    gained: points, reached: after > before ? after : null, echoes: unheard * ECHOES.bondRank,
  };
}

const RANK_TALLIES: [AffinityRank, keyof Tally][] = [[FRIENDLY, 'bondsFriendly'], [CLOSE, 'bondsClose'], [SOULBOUND, 'bondsSoulbound']];
export async function countRank(tx: Tx, { playerId, speciesId, affinity }: CreatureRow, { values, echoes }: Pick<Growth, 'values' | 'echoes'>) {
  const passed = RANK_TALLIES.filter(([rank]) => rankOf(affinity) < rank && rankOf(values.affinity) >= rank);
  await count(tx, playerId, Object.fromEntries(passed.map(([, tally]) => [tally, 1])));
  if (echoes) await gainEchoes(tx, playerId, youngest(getSpecies(speciesId)).id, echoes);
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
