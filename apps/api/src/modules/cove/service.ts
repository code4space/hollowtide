import type { Balances, CoveView, SearchResult, SwapBody, TideView, Treat } from '@hollowtide/contracts';
import { CORNERS, CREW_ROOM, findSpot, SPOTS, type Corner, type Spot } from '../../content/cove.js';
import { FINDS } from '../../content/finds.js';
import { findIsland } from '../../content/islands.js';
import { eventOf, SWAPS_A_DAY, type Tide } from '../../content/tides.js';
import { GIFT_IDS } from '../../content/treats.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { combined, grantReward, spendAll, type Amounts } from '../../economy/ledger.js';
import { chance, pick } from '../../engine/rng.js';
import { conflict, notFound, rejected } from '../../http/errors.js';
import { luckOf } from '../bond/mood.js';
import { requireFeature, stepFrom } from '../guide/progress.js';
import { openWith } from '../../content/journey.js';
import { dayOf } from '../journal/calendar.js';
import { count, onceToday, spotKey } from '../journal/counters.js';
import { inPeriod, loadSnapshot, type Snapshot } from '../journal/snapshot.js';
import { bondedCrew } from '../roster/service.js';
import { discover, findView } from './finds.js';

const isOpen = ({ opensWith }: Corner, { facts }: Snapshot) => opensWith === null || facts.finished(opensWith);
const tideView = ({ id, name, text, favours }: Tide, endsAt: string): TideView => ({ id, name, text, favours, endsAt });
const swapKey = (nth: number) => `swap:${nth}`;
const tideOf = ({ day, facts, journeyStep }: Snapshot) => (openWith(stepFrom(journeyStep, facts), facts).includes('tides') ? eventOf(day) : null);
const today = ({ counts, day }: Snapshot, key: string) => counts.get(inPeriod(key, day.id)) ?? 0;

export async function coveView(db: Db | Tx, playerId: string): Promise<CoveView> {
  const snapshot = await loadSnapshot(db, playerId);
  const { day, facts } = snapshot;
  const tide = tideOf(snapshot);
  const corners = CORNERS.map((corner) => ({ corner, open: isOpen(corner, snapshot) }));
  const swaps = Array.from({ length: SWAPS_A_DAY }, (_, nth) => today(snapshot, swapKey(nth))).filter(Boolean).length;
  return {
    corners: corners.map(({ corner: { id, name, opensWith }, open }) => ({ id, name, open, opensWith: open || !opensWith ? null : `Finish ${findIsland(opensWith)!.name}` })),
    spots: SPOTS.filter(({ corner }) => corners.some((place) => place.open && place.corner.id === corner))
      .map(({ id, corner, name, hint }) => ({ id, corner, name, hint, searched: today(snapshot, spotKey(id)) > 0 })),
    crew: await bondedCrew(db, playerId, CREW_ROOM), finds: FINDS.filter(({ id }) => facts.found(id)).map(findView), looked: facts.landmarks,
    tide: tide && tideView(tide, day.endsAt), swapsLeft: tide?.id === 'marketDay' ? SWAPS_A_DAY - swaps : 0, refreshesAt: day.endsAt,
  };
}

const PRESENT_CHANCE = 0.3;
// The same for one player all day long
export function lootOf(playerId: string, dayId: string, { id, foods }: Pick<Spot, 'id' | 'foods'>, tide: Tide | null): Amounts {
  const luck = luckOf(playerId, dayId, id);
  const present = tide?.finds === 'gifts' || chance(luck, PRESENT_CHANCE);
  const treats: Amounts = tide?.finds === 'gifts' ? {} : { [pick(luck, foods)]: tide?.finds === 'double' ? 2 : 1 };
  return [treats, present ? { [pick(luck, GIFT_IDS)]: 1 } : {}, tide?.extra ?? {}].reduce(combined);
}

export const searchSpot = (db: Db, playerId: string, spotId: string): Promise<SearchResult> => withPlayer(db, playerId, async (tx) => {
  const spot = findSpot(spotId);
  const snapshot = await loadSnapshot(tx, playerId);
  if (!spot || !isOpen(CORNERS.find(({ id }) => id === spot.corner)!, snapshot)) throw notFound('There is nothing like that here');
  // Mission finds do not wait for tomorrow
  const find = await discover(tx, playerId, { spot: spotId });
  const fresh = await onceToday(tx, playerId, spotKey(spotId), snapshot.day.id);
  if (!fresh && !find) throw conflict('already_searched', 'You have been through this today. The tide brings more tomorrow');
  let balances: Partial<Balances> = {};
  if (fresh) {
    balances = lootOf(playerId, snapshot.day.id, spot, tideOf(snapshot));
    await grantReward(tx, playerId, balances, 'cove', `cove:${snapshot.day.id}:${spotId}`);
    await count(tx, playerId, { spotsSearched: 1 });
  }
  return { cove: await coveView(tx, playerId), text: find?.text ?? spot.says, balances, find };
});

export const swapTreats = (db: Db, playerId: string, { give, take }: SwapBody): Promise<CoveView> => withPlayer(db, playerId, async (tx) => {
  await requireFeature(tx, playerId, 'tides');
  const { id: day, ...period } = dayOf();
  if (eventOf(period).id !== 'marketDay') throw rejected('no_market', 'Oddment is not selling today');
  if (give === take) throw rejected('same_treat', 'That would be the same one');
  for (let nth = 0; nth < SWAPS_A_DAY; nth++) {
    if (!(await onceToday(tx, playerId, swapKey(nth), day))) continue;
    await spendAll(tx, playerId, { [give]: -1, [take]: 1 } as Record<Treat, number>, 'market', `market:${day}:${nth}`);
    return coveView(tx, playerId);
  }
  throw rejected('market_closed', 'Oddment has packed up for today');
});
