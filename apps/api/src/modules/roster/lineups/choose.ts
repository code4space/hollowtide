import { STRATEGIES, type JobId, type Lean, type StrategyDef } from '../../../content/strategies.js';
import { powerRating } from '../../../engine/stats.js';
import type { Foes, Scouted } from '../scout.js';
import { canDo, measureOf } from './jobs.js';
import { scaleOf, strongestOfKind, trios, type Scale } from './scale.js';
import { AXES, candidate, shapeOf, type Candidate, type Shape } from './shape.js';
import { foundIn, type Found } from './together.js';

export interface Chosen {
  strategy: StrategyDef; shape: Shape; jobs: { member: Candidate; job: JobId }[]; score: number;
  // What they do for each other, and what this strategy is built on
  found: Found[]; main: Found | null;
  isLacking: boolean;
}
export interface Crew { foes: Foes; pool: Candidate[]; scale: Scale; shapes: Shape[]; fit: (job: JobId, member: Candidate) => number }

const JOBS = [...new Set(STRATEGIES.flatMap(({ jobs }) => jobs))];
// Enough of each for a real choice, few enough to try all teams
const POOL = { each: 3, strong: 6, most: 26 };
const CONSIDERED = 70;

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
  const all = strongestOfKind(free).sort((a, b) => b.power - a.power).slice(0, CONSIDERED).map((each) => candidate(each, scale.read, foes));
  const alone = new Map(all.map((each) => [each, each.parts[0]! + powerRating(each.scouted.setup.stats) / 2000 + each.parts[7]! + each.parts[2]! / 30]));
  const pool = poolOf(all, alone);
  const shapes = trios(pool).map(shapeOf);
  const most = new Map(JOBS.map((job) => [job, pool.reduce((top, each) => Math.max(top, measureOf(job, each)), 1e-6)]));
  const fits = new Map(pool.map((each) => [each, new Map(JOBS.map((job) => [job, measureOf(job, each) / most.get(job)!]))]));
  return {
    foes, pool, scale, shapes,
    fit: (job, member) => fits.get(member)?.get(job) ?? measureOf(job, member) / most.get(job)!,
  };
}

const KEY = 0.25;
const OTHERS = 0.1;
const ORDERS: [number, number, number][] = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
type Fitting = (member: Candidate) => number[];
const fittingFor = ({ fit, pool }: Pick<Crew, 'fit' | 'pool'>, { jobs }: StrategyDef): Fitting => {
  const of = (member: Candidate) => jobs.map((job) => fit(job, member));
  const known = new Map(pool.map((member) => [member, of(member)]));
  return (member) => known.get(member) ?? of(member);
};
// Who does what, so that everybody is where they do most good
function castOf(team: Candidate[], fitting: Fitting): { order: number[]; worth: number } {
  const fits = team.map(fitting);
  let best = { order: ORDERS[0]!, worth: -1 };
  for (const order of ORDERS) {
    let worth = 0;
    for (let place = 0; place < order.length; place++) worth += (fits[order[place]!]?.[place] ?? 0) * (place === 0 ? KEY : OTHERS);
    if (worth > best.worth) best = { order, worth };
  }
  return best;
}

const CROWDED = 0.05;
const ROUNDS = 3;
// Nobody shows the team of another, and the same faces only where they matter
function settle(scores: number[][], shapes: Shape[]): number[] {
  const topOf = (list: number[], worth: (score: number, index: number) => number) => {
    let [best, most] = [0, -Infinity];
    for (let i = 0; i < list.length; i++) { const value = worth(list[i]!, i); if (value > most) [best, most] = [i, value]; }
    return best;
  };
  const chosen = scores.map((list) => topOf(list, (score) => score));
  for (let round = 0; round < ROUNDS; round++) scores.forEach((list, i) => {
    const others = chosen.filter((_, j) => j !== i);
    const uses = new Map<Candidate, number>();
    for (const index of others) for (const member of shapes[index]!.team) uses.set(member, (uses.get(member) ?? 0) + 1);
    const crowd = ({ team }: Shape) => { let sum = 0; for (const member of team) sum += Math.max(0, (uses.get(member) ?? 0) - 1); return sum * CROWDED; };
    if (others.length < shapes.length) chosen[i] = topOf(list, (score, index) => (others.includes(index) ? -Infinity : score - crowd(shapes[index]!)));
  });
  return chosen;
}

type Leaning = Record<Lean, number>;
export type Judge = (strategy: StrategyDef) => (shape: Shape) => { score: number; order: number[] };
// How far behind the best a team may be before it is no longer worth it
const LEEWAY = 0.12;
const PER_LACK = 1.5;
// How well a team does what a strategy is about
export function judgeOf(crew: Crew): Judge {
  const { shapes, scale } = crew;
  const most = { links: shapes.reduce((top, { links }) => Math.max(top, links), 0.2), weather: shapes.reduce((top, { weather }) => Math.max(top, weather), 0.1) };
  const enough = shapes.reduce((top, { might }) => Math.max(top, might), -Infinity) - LEEWAY;
  const leaningOf = oncePerShape((shape): Leaning => {
    const axes = scale.of(shape.axes);
    const leaning = { links: shape.links / most.links, weather: shape.weather / most.weather, evenness: Infinity } as Leaning;
    for (const axis of AXES) { leaning[axis] = axes[axis] / 100; leaning.evenness = Math.min(leaning.evenness, leaning[axis]); }
    return leaning;
  });
  return (strategy) => {
    const [fitting, wanted] = [fittingFor(crew, strategy), Object.entries(strategy.leans) as [Lean, number][]];
    return (shape) => {
      const { order, worth } = castOf(shape.team, fitting);
      const leaning = leaningOf(shape);
      const lean = wanted.reduce((sum, [key, weight]) => sum + leaning[key] * weight, 0);
      return { order, score: shape.might - PER_LACK * Math.max(0, enough - shape.might) + worth + lean };
    };
  };
}
function oncePerShape<Known>(read: (shape: Shape) => Known): (shape: Shape) => Known {
  const known = new Map<Shape, Known>();
  return (shape) => { const before = known.get(shape) ?? read(shape); known.set(shape, before); return before; };
}

const isBuiltOn = ({ leans }: StrategyDef) => ({ link }: Found) => (leans.weather ? link.kind === 'weather' : leans.links ? link.kind !== 'weather' : false);
// Who begins the main link comes first, then who makes use of it
function placed(order: Candidate[], main: Found | null): Candidate[] {
  if (!main) return order;
  const first = [...new Set([main.giver, main.taker])];
  return [...first, ...order.filter((member) => !first.includes(member))];
}
function cast({ strategy, shape, score, order }: Pick<Chosen, 'strategy' | 'shape' | 'score'> & { order: number[] }): Chosen {
  const found = foundIn(shape.team);
  const main = found.find(isBuiltOn(strategy)) ?? null;
  const jobs = placed(order.flatMap((index) => shape.team[index] ?? []), main).map((member, place) => ({ member, job: strategy.jobs[place]! }));
  return { strategy, shape, score, jobs, found, main, isLacking: !jobs.some(({ member, job }, place) => place === 0 && canDo(job, member)) };
}

export function chooseAll(crew: Crew, judge = judgeOf(crew)): Chosen[] {
  const { shapes } = crew;
  if (!shapes.length) return [];
  const judged = STRATEGIES.map((strategy) => shapes.map(judge(strategy)));
  return settle(judged.map((list) => list.map(({ score }) => score)), shapes).map((at, i) => cast({ strategy: STRATEGIES[i]!, shape: shapes[at]!, ...judged[i]![at]! }));
}
