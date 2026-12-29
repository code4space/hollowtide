import { STRATEGIES, type JobId, type Lean, type StrategyDef } from '../../../content/strategies.js';
import { powerRating } from '../../../engine/stats.js';
import type { Foes, Scouted } from '../scout.js';
import { measureOf } from './jobs.js';
import { scaleOf, strongestOfKind, trios, type Scale } from './scale.js';
import { AXES, candidate, shapeOf, type Candidate, type Shape } from './shape.js';

export interface Chosen { strategy: StrategyDef; shape: Shape; jobs: { member: Candidate; job: JobId }[]; score: number }
export interface Crew { pool: Candidate[]; scale: Scale; shapes: Shape[]; fit: (job: JobId, member: Candidate) => number }

const JOBS = [...new Set(STRATEGIES.flatMap(({ jobs }) => jobs))];
// Enough of each for a real choice, few enough to try all teams
const POOL = { each: 3, strong: 6, most: 26 };

function poolOf(all: Candidate[], alone: Map<Candidate, number>): Candidate[] {
  const byMight = [...all].sort((a, b) => alone.get(b)! - alone.get(a)!);
  const chosen = new Set(byMight.slice(0, POOL.strong));
  // Good at it, but also worth having
  const value = (job: JobId) => { const most = Math.max(...all.map((each) => measureOf(job, each)), 1e-6); return (each: Candidate) => measureOf(job, each) / most + alone.get(each)! / 2; };
  const lists = JOBS.map((job) => { const of = value(job); return all.filter((each) => measureOf(job, each) > 0).sort((a, b) => of(b) - of(a)); });
  for (let place = 0; place < POOL.each; place++) for (const list of lists) if (list[place] && chosen.size < POOL.most) chosen.add(list[place]!);
  return [...chosen];
}

// Everybody counts for the scale, but only who is free can join
export function gather(roster: Scouted[], foes: Foes, free = roster): Crew {
  const scale = scaleOf(roster);
  const all = strongestOfKind(free).map((each) => candidate(each, scale.read, foes));
  const alone = new Map(all.map((each) => [each, each.parts[0]! + powerRating(each.scouted.setup.stats) / 2000 + each.parts[7]! + each.parts[2]! / 30]));
  const pool = poolOf(all, alone);
  const shapes = trios(pool).map(shapeOf);
  const most = new Map(JOBS.map((job) => [job, pool.reduce((top, each) => Math.max(top, measureOf(job, each)), 1e-6)]));
  const fits = new Map(pool.map((each) => [each, new Map(JOBS.map((job) => [job, measureOf(job, each) / most.get(job)!]))]));
  return {
    pool, scale, shapes,
    fit: (job, member) => fits.get(member)?.get(job) ?? measureOf(job, member) / most.get(job)!,
  };
}

const KEY = 0.25;
const OTHERS = 0.1;
const ORDERS: [number, number, number][] = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
// Who does what, so that everybody is where they do most good
export function castOf({ fit }: Pick<Crew, 'fit'>, { jobs }: StrategyDef, team: Candidate[]): { order: Candidate[]; worth: number } {
  let best = { order: team, worth: -1 };
  for (const order of ORDERS) {
    const placed = order.map((index) => team[index]);
    const worth = placed.reduce((sum, member, i) => sum + (member ? fit(jobs[i]!, member) * (i === 0 ? KEY : OTHERS) : 0), 0);
    if (worth > best.worth) best = { order: placed as Candidate[], worth };
  }
  return best;
}
interface Offer { shape: Shape; order: Candidate[]; score: number }
const nameOf = ({ shape }: Offer) => shape.team.map(({ id }) => id).sort().join();
// Nobody shows the team of another. It stays with whoever would lose most without it
function shareOut(lists: Offer[][]): Offer[] {
  const at = lists.map(() => 0);
  const isTaken = (offer: Offer, by: number) => lists.some((list, i) => i !== by && nameOf(list[at[i]!]!) === nameOf(offer));
  const nextFree = (i: number) => lists[i]!.findIndex((offer, place) => place > at[i]! && !isTaken(offer, i));
  for (let moved = true; moved;) {
    moved = false;
    for (let i = 0; i < lists.length; i++) {
      const rivals = lists.flatMap((list, j) => (nameOf(list[at[j]!]!) === nameOf(lists[i]![at[i]!]!) ? [j] : []));
      if (rivals.length < 2) continue;
      const loss = (j: number) => { const next = nextFree(j); return next < 0 ? Infinity : lists[j]![at[j]!]!.score - lists[j]![next]!.score; };
      const gives = rivals.reduce((least, j) => (loss(j) < loss(least) ? j : least));
      if (loss(gives) === Infinity) continue;
      at[gives] = nextFree(gives);
      moved = true;
    }
  }
  return lists.map((list, i) => list[at[i]!]!);
}

export function chooseAll(crew: Crew): Chosen[] {
  const { shapes, scale } = crew;
  const most = { links: shapes.reduce((top, { links }) => Math.max(top, links), 0.2), weather: shapes.reduce((top, { weather }) => Math.max(top, weather), 0.1) };
  const scaled = shapes.map((shape): Record<Lean, number> => {
    const axes = Object.fromEntries(Object.entries(scale.of(shape.axes)).map(([axis, value]) => [axis, value / 100])) as Record<(typeof AXES)[number], number>;
    return { ...axes, links: shape.links / most.links, weather: shape.weather / most.weather, evenness: Math.min(...AXES.map((axis) => axes[axis])) };
  });
  const offers = STRATEGIES.map((strategy) => {
    const leans = Object.entries(strategy.leans) as [Lean, number][];
    return shapes.map((shape, i): Offer => {
      const { order, worth } = castOf(crew, strategy, shape.team);
      return { shape, order, score: shape.might + worth + leans.reduce((sum, [lean, weight]) => sum + scaled[i]![lean] * weight, 0) };
    }).sort((a, b) => b.score - a.score);
  });
  return shareOut(offers).map(({ shape, order, score }, i) => ({ strategy: STRATEGIES[i]!, shape, score, jobs: order.flatMap((member, place) => (member ? [{ member, job: STRATEGIES[i]!.jobs[place]! }] : [])) }));
}
