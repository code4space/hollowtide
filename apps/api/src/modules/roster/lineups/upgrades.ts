import type { UpgradeView } from '@hollowtide/contracts';
import type { JobId } from '../../../content/strategies.js';
import { getSpecies, speciesView } from '../../../content/species.js';
import { teamBonuses } from '../../../engine/setup.js';
import { listed } from '../team.js';
import type { Chosen, Crew, Judge } from './choose.js';
import { JOB_SENSES, moveFor } from './deeds.js';
import { trained, type Growth } from './growth.js';
import { canDo, measureOf } from './jobs.js';
import { shapeOf, type Candidate } from './shape.js';
import { foundIn, nameOf, synergyOf } from './together.js';

const BETTER: Record<JobId, string> = {
  front: 'takes more in front', healer: 'mends more', hitter: 'hits harder', opener: 'hits harder at the start', helper: 'does more for the others', grinder: 'wears them down faster', starter: 'leaves more behind',
  closer: 'makes more of what is left there', caller: 'turns the sky just as well', lover: 'gets more out of the weather', jailer: 'takes more turns away', weakener: 'weakens them more', drummer: 'fills the bar faster',
  soloist: 'makes more of a full bar', keeper: 'keeps the others up longer', breaker: 'breaks a Guard faster',
};

interface Swap { place: number; joins: Candidate; team: Candidate[]; gain: number; isBetterAtIt: boolean }
type Judged = ReturnType<Judge>;
const CLEARLY = 1.15;
// A little weaker is fine for somebody who does the job better
const COST = 0.05;
const GAIN = 0.02;
function swapsWith(chosen: Chosen, joins: Candidate, judged: Judged): Swap[] {
  const team = chosen.jobs.map(({ member }) => member);
  if (team.some(({ reading }) => reading.setup.speciesId === joins.reading.setup.speciesId)) return [];
  return chosen.jobs.flatMap(({ member, job }, place): Swap[] => {
    const next = team.map((each, at) => (at === place ? joins : each));
    const gain = judged(shapeOf(next)).score - chosen.score;
    const isBetterAtIt = canDo(job, joins) && measureOf(job, joins) > measureOf(job, member) * CLEARLY;
    return gain > GAIN || (isBetterAtIt && gain > -COST) ? [{ place, joins, team: next, gain, isBetterAtIt }] : [];
  });
}

const bonusesOf = (team: Candidate[]) => teamBonuses(team.map(({ reading }) => reading.setup)).labels.map((label) => label.split(': ')[0]!);
function reasonFor({ jobs, found, shape }: Chosen, { place, joins, team, isBetterAtIt }: Swap, growth: Growth | null): string {
  const isLater = growth !== null;
  const { member, job } = jobs[place]!;
  const [before, after] = [bonusesOf(shape.team), bonusesOf(team)];
  const links = foundIn(team).map(synergyOf);
  const known = found.map(synergyOf).map(({ name }) => name);
  const link = links.find(({ name, who }) => who.length > 1 && who.includes(joins.id) && !known.includes(name));
  const [gained, lost] = [after.filter((name) => !before.includes(name)), before.filter((name) => !after.includes(name))];
  const told = [
    ...(growth?.kind === 'evolution' ? [`${growth.from.setup.name} can become ${nameOf(joins)}.`] : []),
    ...(isBetterAtIt ? [`${nameOf(joins)} ${isLater ? `then ${BETTER[job]}` : BETTER[job]} than ${nameOf(member)}.`] : []),
    ...(link ? [`${link.name}: ${link.text}`] : gained.length ? [`Together they get ${listed(gained)}.`] : []),
  ];
  return [...(told.length > Number(growth?.kind === 'evolution') ? told : [...told, `${nameOf(joins)} ${isLater ? 'would then be' : 'is'} simply stronger than ${nameOf(member)}.`]), ...(lost.length ? [`It costs you ${listed(lost)}.`] : [])].join(' ');
}
const viewOf = (chosen: Chosen, swap: Swap, growth: Growth | null): UpgradeView => {
  const { member } = chosen.jobs[swap.place]!;
  return {
    place: swap.place, leaves: { id: member.id, name: nameOf(member) }, joins: { id: swap.joins.id, species: speciesView(getSpecies(swap.joins.reading.setup.speciesId)) },
    when: growth ? 'grow' : 'now', why: reasonFor(chosen, swap, growth), needs: growth?.needs ?? null,
  };
};

const SHOWN = { now: 2, grow: 2 };
const FOR_THE_JOB = 0.06;
const worthOf = ({ gain, isBetterAtIt }: Swap) => gain + (isBetterAtIt ? FOR_THE_JOB : 0);
const best = <Kept extends { swap: Swap }>(all: Kept[], count: number): Kept[] => {
  const kept: Kept[] = [];
  for (const each of all.sort((a, b) => worthOf(b.swap) - worthOf(a.swap))) if (kept.length < count && !kept.some(({ swap }) => swap.joins.id === each.swap.joins.id || swap.place === each.swap.place)) kept.push(each);
  return kept;
};

// What more training does for one of them, told only when it is the heart of the team
function ownGrowth(chosen: Chosen, crew: Crew, growths: Growth[]): UpgradeView[] {
  const [key] = chosen.jobs;
  if (!key) return [];
  const change = growths.find(({ from, kind }) => kind === 'evolution' && chosen.jobs.some(({ member }) => member.id === from.id));
  const next = change ?? trained(key.member.scouted, moveFor(key.member.reading, JOB_SENSES[key.job]), crew);
  if (!next) return [];
  const place = chosen.jobs.findIndex(({ member }) => member.id === next.from.id);
  const { member, job } = chosen.jobs[place]!;
  if (measureOf(job, next.grown) <= measureOf(job, member)) return [];
  const name = nameOf(next.grown);
  return [{
    place, leaves: { id: member.id, name: nameOf(member) }, joins: { id: member.id, species: speciesView(getSpecies(next.grown.reading.setup.speciesId)) }, when: 'grow',
    why: next.kind === 'evolution' ? `As ${name} it ${BETTER[job]}.` : `${name} then ${BETTER[job]}, and that is what this team lives on.`, needs: next.needs,
  }];
}

// Growths are null where all are equal, so nobody has to train
export function upgradesOf(chosen: Chosen, crew: Crew, judge: Judge, growths: Growth[] | null): UpgradeView[] {
  const judged = judge(chosen.strategy);
  const inTeam = new Set(chosen.jobs.map(({ member }) => member.id));
  const now = crew.pool.filter(({ id }) => !inTeam.has(id)).flatMap((joins) => swapsWith(chosen, joins, judged).map((swap) => ({ swap })));
  const later = (growths ?? []).filter(({ from }) => !inTeam.has(from.id)).flatMap((growth) => swapsWith(chosen, growth.grown, judged).map((swap) => ({ swap, growth })));
  const own = growths ? ownGrowth(chosen, crew, growths) : [];
  const ready = best(now, SHOWN.now);
  // Nobody grows into somebody who is already here
  const isHere = ({ from, grown }: Growth) => from.setup.speciesId !== grown.reading.setup.speciesId && crew.pool.some(({ reading }) => reading.setup.speciesId === grown.reading.setup.speciesId);
  const others = later.filter(({ swap, growth }) => !isHere(growth) && !ready.some((each) => each.swap.joins.id === swap.joins.id));
  return [
    ...ready.map(({ swap }) => viewOf(chosen, swap, null)),
    ...best(others, SHOWN.grow - own.length).map(({ swap, growth }) => viewOf(chosen, swap, growth)), ...own,
  ];
}
