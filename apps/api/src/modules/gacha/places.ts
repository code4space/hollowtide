import type { Feature, PlaceId, PlaceView } from '@hollowtide/contracts';
import { lockText, openWith } from '../../content/journey.js';
import { onlyIn, passingAt, PLACES, poolOf, type Place } from '../../content/places.js';
import { speciesView, type Species } from '../../content/species.js';
import { HOLLOW_TALES } from '../../content/tales/hollows.js';
import type { PlayerRow } from '../../db/schema.js';
import { stepFrom } from '../guide/progress.js';
import { inPeriod, type Snapshot } from '../journal/snapshot.js';
import { chanceOfTiers, plainShares, RARE_TIERS } from './odds.js';

export const HOME: PlaceId = 'glade';
export const OPENED_BY: Record<PlaceId, Feature> = { glade: 'encounter', stair: 'stair', orrery: 'orrery' };
export const lookKey = (place: PlaceId) => `look:${place}`;

const seenOnly = (species: Species, { facts }: Snapshot) => (facts.met.has(species.id) ? speciesView(species) : null);

function placeView({ id, name, where, tagline, elements, habit, grown }: Place, open: boolean, arrival: boolean, lens: PlayerRow['lens'], snapshot: Snapshot): PlaceView {
  const { facts, day, week, counts } = snapshot;
  const befriended = new Set(facts.kin);
  const pool = poolOf(id);
  return {
    id, name, where, tagline, elements, habit, open, opensWith: open ? null : lockText(OPENED_BY[id]),
    rare: chanceOfTiers(plainShares({ place: id, kinds: facts.kin.length }), RARE_TIERS), grown,
    kinds: {
      all: pool.length, befriended: pool.filter((species) => befriended.has(species)).length,
      onlyHere: pool.filter(onlyIn).map((species) => ({ species: seenOnly(species, snapshot), befriended: befriended.has(species) })),
    },
    passing: open ? { species: seenOnly(passingAt(id, week.index), snapshot), endsAt: week.endsAt } : null,
    lens: habit.id === 'lens' ? lens : null, look: open && !counts.has(inPeriod(lookKey(id), day.id)), arrival: arrival ? HOLLOW_TALES[id].arrival : null,
  };
}

// Arrived is the hollow somebody just walked into for the first time
export function placeViews({ lens }: Pick<PlayerRow, 'lens'>, snapshot: Snapshot, arrived: PlaceId | null): PlaceView[] {
  const { facts, journeyStep } = snapshot;
  const open = openWith(stepFrom(journeyStep, facts), facts);
  // Nobody walks to the first one, so it counts from the first search
  const isNew = ({ id }: Place) => id === arrived || (id === HOME && facts.tally('draws') === 0);
  return PLACES.map((place) => placeView(place, open.includes(OPENED_BY[place.id]), isNew(place), lens, snapshot));
}
