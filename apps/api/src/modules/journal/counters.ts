import { sql } from 'drizzle-orm';
import type { Tx } from '../../db/client.js';
import { counters } from '../../db/schema.js';
import { dayOf, weekOf } from './calendar.js';

const PERIODIC = [
  'battlesWon', 'arenaWon', 'highStakesWon', 'elitesBeaten', 'wardensBeaten', 'cleanWins', 'guardsBroken', 'weaknessHits', 'healed', 'shielded',
  'finishers', 'placesCleared', 'choicesMade', 'campsReached', 'draws', 'befriended', 'skillsRaised', 'towerFloors',
] as const;
const LIFETIME = ['evolved', 'starsGained', 'secretsFound', 'rivalsBeaten', 'moonCharmsUsed', 'reactions', 'keepsakesFound'] as const;
export type Counter = (typeof PERIODIC)[number] | (typeof LIFETIME)[number];
export type Tally = Partial<Record<Counter, number>>;

const isPeriodic = (key: string) => PERIODIC.some((counter) => counter === key);
// About one kind: befriended, seen, won with
type KindKey = `${'kin' | 'seen' | 'wins'}:${number}`;
export const kinKey = (speciesId: number): KindKey => `kin:${speciesId}`;
export const seenKey = (speciesId: number): KindKey => `seen:${speciesId}`;
export const winsKey = (speciesId: number): KindKey => `wins:${speciesId}`;
export const bondKey = (speciesId: number) => `bond:${speciesId}`;

export async function count(tx: Tx, playerId: string, tally: Tally | Record<KindKey, number>) {
  const [day, week] = [dayOf().id, weekOf().id];
  const rows = Object.entries(tally).filter(([, value]) => value > 0)
    .flatMap(([key, value]) => (isPeriodic(key) ? ['', day, week] : ['']).map((period) => ({ playerId, key, period, value })));
  if (!rows.length) return;
  await tx.insert(counters).values(rows)
    .onConflictDoUpdate({ target: [counters.playerId, counters.key, counters.period], set: { value: sql`${counters.value} + excluded.value` } });
}

// Keeps the highest value ever reached
export async function raiseTo(tx: Tx, playerId: string, key: string, value: number) {
  await tx.insert(counters).values({ playerId, key, period: '', value })
    .onConflictDoUpdate({ target: [counters.playerId, counters.key, counters.period], set: { value: sql`greatest(${counters.value}, excluded.value)` } });
}
