import { TEAM_SIZE } from '../../../content/economy.js';
import { placeNamed, placesOf } from '../../../content/places.js';
import { WILD_SPECIES, type Species } from '../../../content/species.js';
import type { JobId } from '../../../content/strategies.js';
import { unitSetup } from '../../../engine/setup.js';
import { creatureStats, powerRating } from '../../../engine/stats.js';
import type { Deeds } from '../evolution.js';
import type { Scouted } from '../scout.js';
import type { Chosen, Crew } from './choose.js';
import type { Growth } from './growth.js';
import { canDo, measureOf } from './jobs.js';
import { candidate, type Candidate } from './shape.js';

const DOES: Record<JobId, string> = {
  front: 'stands in front', healer: 'keeps the others up', hitter: 'hits hard', opener: 'hits hard at once', helper: 'makes the others stronger', grinder: 'wears a foe down', starter: 'leaves something on a foe',
  closer: 'sets it off', caller: 'turns the sky', lover: 'likes that sky', jailer: 'takes a turn from a foe', weakener: 'takes the strength out of a hit', drummer: 'fills the bar', soloist: 'knows what to do with a full bar',
  keeper: 'keeps the others up', breaker: 'breaks a Guard',
};
export interface Beyond { away: Scouted[]; growths: Growth[]; deeds: Deeds }

const asWild = (species: Species, { scale }: Pick<Crew, 'scale'>): Candidate => {
  const setup = unitSetup(species, scale.level, creatureStats(species, scale.level, 1, 'even'));
  return candidate({ id: String(species.id), row: {} as Scouted['row'], setup, power: powerRating(setup.stats), strikes: [], fears: [], talents: [] }, scale.read, []);
};
// Whoever could do it, the nearest first. A stranger is never named
function whoCould(job: JobId, crew: Crew, { away, growths, deeds }: Beyond): string {
  const gone = away.map((each) => candidate(each, crew.scale.read, [])).find((each) => canDo(job, each));
  if (gone) return `${gone.reading.setup.name} could, but is away at the moment.`;
  const growing = growths.find(({ grown }) => canDo(job, grown));
  if (growing) return `${growing.from.setup.name} could grow into it. ${growing.needs}.`;
  const living = WILD_SPECIES.filter((species) => placesOf(species).length > 0).map((species) => ({ species, wild: asWild(species, crew) })).filter(({ wild }) => canDo(job, wild));
  const met = living.filter(({ species }) => deeds.met.has(species.id)).sort((a, b) => a.species.tier - b.species.tier || measureOf(job, b.wild) - measureOf(job, a.wild))[0];
  if (met) return `${met.species.name} could, and you have met one. Look in ${inside(placeNamed(placesOf(met.species)[0]!).name)}.`;
  const homes = [...Map.groupBy(living.flatMap(({ species }) => placesOf(species)), (id) => id)].sort(([, a], [, b]) => b.length - a.length);
  return homes[0] ? `Somebody who can comes to ${inside(placeNamed(homes[0][0]).name)} now and then.` : '';
}
const inside = (name: string) => name.replace(/^The /, 'the ');

const COUNTS = ['', 'One place is', 'Two places are', 'Three places are'];
export function lacksOf({ strategy, jobs, isLacking }: Pick<Chosen, 'strategy' | 'jobs' | 'isLacking'>, crew: Crew, beyond: Beyond): string | null {
  const empty = TEAM_SIZE - jobs.length;
  // An empty place matters most when somebody for the key job is there
  const job = isLacking ? strategy.jobs[0] : strategy.jobs[jobs.length];
  if (!isLacking && !empty) return null;
  const missing = isLacking ? strategy.without.lacks : `${COUNTS[empty]} still empty. This wants somebody who ${DOES[job!]}.`;
  return [missing, whoCould(job!, crew, beyond)].filter(Boolean).join(' ');
}
