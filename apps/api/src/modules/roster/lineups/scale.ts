import type { AxisId } from '@hollowtide/contracts';
import { TEAM_SIZE } from '../../../content/economy.js';
import type { Scouted } from '../scout.js';
import { openReader, type Reader } from './reading.js';
import { AXES, axesOf, candidate, type Candidate } from './shape.js';

export type Axes = Record<AxisId, number>;
// The same for every team of one crew, whatever the foes
export interface Scale { level: number; read: Reader; of: (axes: Axes) => Axes }

// Between a poor team and the best here, or a good one where all are poor
const POOR: Axes = { burst: 1.5, staying: 0.8, control: 0, tempo: 0.1, reach: 0.45, momentum: 1.3 };
const GOOD: Axes = { burst: 2.8, staying: 1.7, control: 0.15, tempo: 0.35, reach: 0.9, momentum: 2.8 };
const LEADING = 6;
const TRIED = 6;

const trained = ({ roleSkillRank, elementSkillRank, signatureSkillRank }: Scouted['row']) => roleSkillRank + elementSkillRank + signatureSkillRank;
const PER_RANK = 0.02;
// Enough for any choice, and quick to read
const CONSIDERED = 60;
// Of two alike only the better one can join
export function strongestOfKind(roster: Scouted[]): Scouted[] {
  const kinds = new Map<number, Scouted>();
  const worth = ({ power, row }: Scouted) => power * (1 + trained(row) * PER_RANK);
  for (const each of roster) {
    const known = kinds.get(each.setup.speciesId);
    if (!known || worth(each) > worth(known)) kinds.set(each.setup.speciesId, each);
  }
  return [...kinds.values()].sort((a, b) => worth(b) - worth(a)).slice(0, CONSIDERED);
}
// Of those who do the fighting
export function levelOf(roster: Scouted[]): number {
  const top = roster.map(({ setup }) => setup.level).sort((a, b) => b - a).slice(0, LEADING);
  return Math.round(top.reduce((sum, level) => sum + level, 0) / Math.max(1, top.length)) || 1;
}

export function trios<Member>(pool: Member[]): Member[][] {
  if (pool.length <= TEAM_SIZE) return pool.length ? [pool] : [];
  const teams: Member[][] = [];
  for (let a = 0; a < pool.length; a++) for (let b = a + 1; b < pool.length; b++) for (let c = b + 1; c < pool.length; c++) teams.push([pool[a]!, pool[b]!, pool[c]!]);
  return teams;
}

function topsOf(crew: Candidate[]): Axes {
  const alone = new Map(crew.map((each) => [each, axesOf([each])]));
  return Object.fromEntries(AXES.map((axis) => {
    const best = [...crew].sort((a, b) => alone.get(b)![axis] - alone.get(a)![axis]).slice(0, TRIED);
    return [axis, trios(best).reduce((top, team) => Math.max(top, axesOf(team)[axis]), GOOD[axis])];
  })) as Axes;
}

const KEPT = 200;
const known = new Map<string, Axes>();
const signatureOf = (crew: Scouted[]) => crew.map(({ setup, row }) => `${setup.speciesId}.${setup.level}.${row.star}.${row.temperament}.${Object.values(setup.skillRanks).join('')}.${setup.even ?? ''}`).sort().join();

export function scaleOf(roster: Scouted[]): Scale {
  const crew = strongestOfKind(roster);
  const level = levelOf(roster);
  const read = openReader(level);
  const signature = signatureOf(crew);
  const tops = known.get(signature) ?? topsOf(crew.map((each) => candidate(each, read, [])));
  // The oldest goes first
  known.delete(signature);
  known.set(signature, tops);
  if (known.size > KEPT) known.delete(known.keys().next().value!);
  const share = (axis: AxisId, value: number) => Math.round(100 * Math.min(1, Math.max(0, (value - POOR[axis]) / (tops[axis] - POOR[axis]))));
  return { level, read, of: (axes) => Object.fromEntries(AXES.map((axis) => [axis, share(axis, axes[axis])])) as Axes };
}

export const axesFor = (team: Scouted[], roster: Scouted[]): Axes | undefined => {
  if (!team.length) return undefined;
  const { read, of } = scaleOf(roster);
  return of(axesOf(team.map((each) => candidate(each, read, []))));
};
