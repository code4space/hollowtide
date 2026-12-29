import { sql } from 'drizzle-orm';
import type { CareAct } from '@hollowtide/contracts';
import type { Tx } from '../../db/client.js';
import { counters } from '../../db/schema.js';
import { dayOf, weekOf } from './calendar.js';

const PERIODIC = [
  'battlesWon', 'arenaWon', 'highStakesWon', 'elitesBeaten', 'wardensBeaten', 'cleanWins', 'guardsBroken', 'weaknessHits', 'healed', 'shielded',
  'finishers', 'placesCleared', 'choicesMade', 'campsReached', 'draws', 'befriended', 'skillsRaised', 'towerFloors',
  'cared', 'wishesGranted', 'spotsSearched', 'millShifts',
] as const;
const LIFETIME = [
  'evolved', 'raised', 'trialsPassed', 'starsGained', 'secretsFound', 'rivalsBeaten', 'moonCharmsUsed', 'reactions', 'keepsakesFound',
  'goalsClaimed', 'bondsFriendly', 'bondsClose', 'bondsSoulbound', 'errandsDone', 'sleepersBeaten',
  'amberWardens', 'amberDepths', 'amberSpire', 'noSupportWins', 'oneElementWins', 'threeNaturesWins', 'chainRounds', 'allBroken', 'habitsAnswered',
] as const;
export type Counter = (typeof PERIODIC)[number] | (typeof LIFETIME)[number];
export type Tally = Partial<Record<Counter, number>>;

const isPeriodic = (key: string) => PERIODIC.some((counter) => counter === key);
// About one kind: befriended, seen, won with
type KindKey = `${'kin' | 'seen' | 'wins'}:${number}`;
type DeedKey = `care:${CareAct}` | `find:${string}` | `landmark:${string}`;
export const kinKey = (speciesId: number): KindKey => `kin:${speciesId}`;
export const seenKey = (speciesId: number): KindKey => `seen:${speciesId}`;
export const winsKey = (speciesId: number): KindKey => `wins:${speciesId}`;
export const careKey = (act: CareAct): DeedKey => `care:${act}`;
export const findKey = (id: string): DeedKey => `find:${id}`;
export const landmarkKey = (id: string): DeedKey => `landmark:${id}`;
export const spotKey = (id: string) => `spot:${id}`;
export const knowledgeKey = (speciesId: number) => `known:${speciesId}`;

export async function count(tx: Tx, playerId: string, tally: Partial<Record<Counter | KindKey | DeedKey, number>>) {
  const [day, week] = [dayOf().id, weekOf().id];
  const rows = (Object.entries(tally) as [string, number][]).filter(([, value]) => value > 0)
    .flatMap(([key, value]) => (isPeriodic(key) ? ['', day, week] : ['']).map((period) => ({ playerId, key, period, value })));
  if (!rows.length) return;
  await tx.insert(counters).values(rows)
    .onConflictDoUpdate({ target: [counters.playerId, counters.key, counters.period], set: { value: sql`${counters.value} + excluded.value` } });
}

// False when it already happened that day
export async function onceToday(tx: Tx, playerId: string, key: string, period: string): Promise<boolean> {
  const rows = await tx.insert(counters).values({ playerId, key, period, value: 1 }).onConflictDoNothing().returning({ key: counters.key });
  return rows.length > 0;
}

// Keeps the highest value ever reached
export async function raiseTo(tx: Tx, playerId: string, key: string, value: number) {
  await tx.insert(counters).values({ playerId, key, period: '', value })
    .onConflictDoUpdate({ target: [counters.playerId, counters.key, counters.period], set: { value: sql`greatest(${counters.value}, excluded.value)` } });
}
