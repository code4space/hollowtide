import type { AxisId, CommandId, Element, LineupMember, LineupView } from '@hollowtide/contracts';
import { COMMANDS } from '../../../content/captain.js';
import { TEAM_SIZE } from '../../../content/economy.js';
import { ELEMENTS } from '../../../content/elements.js';
import { STRATEGIES, type Part, type StrategyDef } from '../../../content/strategies.js';
import { WEATHERS } from '../../../content/weather.js';
import { reportOf, type Foes } from '../scout.js';
import { listed } from '../team.js';
import type { Chosen, Crew } from './choose.js';
import { callerOf, capital, deedFor, JOB_SENSES, leaverOf, moveFor, speaker, takerOf, waiterOf } from './deeds.js';
import { canDo, measureOf } from './jobs.js';
import { LINKS } from './links.js';
import type { Sense } from './senses.js';
import { covers, fears, type Candidate } from './shape.js';
import { nameOf, partIn, strikeOf, type Found } from './together.js';

type Seat = Chosen['jobs'][number];
// What the main link asks of somebody, if it has a part in it
function linkMove(main: Found | null, member: Candidate): string | null {
  if (!main) return null;
  const { link, giver } = main;
  if (link.kind === 'weather') return member === giver ? callerOf(giver.reading, link.id) : takes(main, member) ? strikeOf(member, WEATHERS[link.id].elements) : null;
  if (link.kind === 'drawn') return member === main.taker ? waiterOf(member.reading) : null;
  const cue = link.kind === 'reaction' ? link.reaction.status : link.id;
  if (member === giver) return leaverOf(member.reading, cue);
  return member !== main.taker ? null : link.kind === 'gain' ? takerOf(member.reading, link.id) : strikeOf(member, [link.reaction.trigger]);
}
const takes = ({ link }: Found, { ties }: Candidate) => ties[LINKS.indexOf(link)]!.takes > 0;
const suits = ({ member, job }: Seat, main: Found | null) => (job === 'lover' && main ? takes(main, member) : canDo(job, member));
const partOf = (seat: Seat, main: Found | null): Part => {
  const { member: { reading }, job } = seat;
  return { name: reading.setup.name, move: linkMove(main, seat.member) ?? moveFor(reading, JOB_SENSES[job]), ultimate: reading.ultimate.name, suits: suits(seat, main) };
};
const NOBODY: Part = { name: 'a friend you have yet to meet', move: 'whatever it does best', ultimate: 'its best move', suits: false };

export function planOf({ strategy, jobs, main, isLacking }: Pick<Chosen, 'strategy' | 'jobs' | 'main' | 'isLacking'>): string[] {
  const parts = jobs.map((seat) => partOf(seat, main));
  const [one = NOBODY, two = NOBODY, three = NOBODY] = parts;
  const missing = isLacking ? strategy.plan.findIndex(({ of }) => of === 0) : -1;
  return strategy.plan.map(({ of, say }, i) => {
    if (i === missing) return strategy.without.step;
    const part = parts[of];
    return part && of > 0 && !part.suits ? `${part.name} lends a hand with ${part.move}, wherever it is needed.` : capital(say(one, two, three));
  });
}

const BEST_HERE = 'Nobody else in this crew does it better.';
const ROUNDS_OFF = 'With it, every role is filled.';
const HELPS_OUT = 'Lends a hand';
export function membersOf({ strategy, jobs, found, main }: Chosen, { fit }: Pick<Crew, 'fit'>): LineupMember[] {
  const say = speaker(STRATEGIES.indexOf(strategy));
  const said = new Set<string>();
  const fresh = (options: (string | null)[]) => { const text = options.find((each) => each && !said.has(each)); if (text) said.add(text); return text; };
  const isFull = new Set(jobs.map(({ member }) => member.reading.setup.role)).size === TEAM_SIZE;
  return jobs.map((seat, place) => {
    const { member, job } = seat;
    const isAble = suits(seat, main);
    const deed = deedFor(member.reading, isAble ? JOB_SENSES[job] : []);
    const links = [...(main ? [main] : []), ...found];
    const second = fresh([...links.map((each) => partIn(each, member)), isAble && fit(job, member) >= 1 ? BEST_HERE : null, isFull ? ROUNDS_OFF : null]);
    return { creatureId: member.id, job: isAble ? strategy.titles[place]! : HELPS_OUT, why: [say(deed, nameOf(member)), ...(second ? [second] : [])].join(' ') };
  });
}

const by = (team: Candidate[], of: (member: Candidate) => number) => team.reduce((best, each) => (of(each) > of(best) ? each : best));
const does = (team: Candidate[], sense: Sense) => {
  const member = by(team, ({ reading }) => reading.each[sense]);
  return member.reading.each[sense] > NOTED ? { name: nameOf(member), move: deedFor(member.reading, [sense]).name } : null;
};
const NOTED = 0.02;
const VERY = 60;
const HARDLY = 12;

const STRONG: Record<AxisId, (team: Candidate[]) => string | null> = {
  burst: (team) => {
    const first = by(team, ({ parts: [, , , speed, opening] }) => speed * opening);
    return `Strong from the first round on. ${nameOf(first)}'s ${moveFor(first.reading, ['strike'])} does not need to warm up.`;
  },
  staying: (team) => {
    const [healer, front] = [does(team, 'heal') ?? does(team, 'shield'), by(team, ({ reading }) => reading.bulk)];
    return healer && healer.name !== nameOf(front) ? `Hard to wear down. ${nameOf(front)} can take a lot, and ${healer.name}'s ${healer.move} gives some of it back.` : `Hard to wear down, and ${nameOf(front)} most of all.`;
  },
  control: (team) => { const jailer = does(team, 'hold') ?? does(team, 'weaken'); return jailer && `Spoils their plans. ${jailer.name}'s ${jailer.move} sees to it.`; },
  tempo: (team) => `Quick on its feet. ${nameOf(by(team, ({ reading }) => reading.speed))} acts before most foes do.`,
  reach: (team) => { const sweeper = does(team, 'sweep'); return sweeper && `Reaches all of them at once with ${sweeper.name}'s ${sweeper.move}.`; },
  momentum: (team) => {
    const { setup, ultimate } = by(team, ({ ultimate: worth }) => worth).reading;
    return `${does(team, 'momentum') ? 'The bar fills quickly' : 'A full bar means something here'}. ${setup.name}'s ${ultimate.name} is worth the wait.`;
  },
};
const MANY = 6;
const SHOWN = { strengths: 3, weaknesses: 3, commands: 3 };
export function strengthsOf({ shape: { team } }: Chosen, axes: Record<AxisId, number>, foes: Foes): string[] {
  const [report, struck] = [reportOf(team.map(({ scouted }) => scouted), foes), ELEMENTS.filter((element) => team.some((member) => covers(member, element)))];
  const hard = report.covers.filter(({ by: names }) => names.length > 0);
  const known = (Object.entries(axes) as [AxisId, number][]).sort(([, a], [, b]) => b - a);
  const told = known.filter(([, value]) => value >= VERY).flatMap(([axis]) => STRONG[axis](team) ?? []);
  return [
    ...(foes.length && hard.length ? [`Hits ${hard.length === foes.length ? 'everything here' : listed(hard.map(({ foe }) => foe.join(' and ')).slice(0, 2))} on a weak spot. Thank ${listed([...new Set(hard.flatMap(({ by: names }) => names))])} for that.`] : []),
    ...(told.length ? told : [STRONG[known[0]![0]](team) ?? '']),
    ...(!foes.length && struck.length >= MANY ? [`Between them they find a weak spot on ${struck.length} of ${ELEMENTS.length} elements.`] : []),
  ].filter(Boolean).slice(0, SHOWN.strengths);
}

const WEAK: Record<AxisId, string> = {
  burst: 'A slow start. The first two rounds belong to the others.', staying: 'Thin. Two good hits, and somebody lies down.', control: 'Nobody here can stop a foe that has made up its mind.',
  tempo: 'Slow feet. Most foes act first.', reach: 'One foe at a time. The other two do as they like meanwhile.', momentum: 'The bar fills slowly here. Do not wait for an ultimate.',
};
// Worse than not being quick is falling down
const SORE: AxisId[] = ['staying', 'burst', 'tempo', 'momentum', 'control', 'reach'];
const ALONE = 0.2;
const NEEDS_NONE: Partial<Record<AxisId, Sense>> = { control: 'hold', reach: 'sweep' };
const isTrue = (axis: AxisId, team: Candidate[]) => { const sense = NEEDS_NONE[axis]; return !sense || !team.some(({ reading }) => reading.each[sense] > 0 || (reading.ultimate.worth[sense] ?? 0) > 0); };
export function weaknessesOf({ strategy, jobs, shape: { team } }: Chosen, { fit }: Pick<Crew, 'fit'>, axes: Record<AxisId, number>, foes: Foes): string[] {
  const { worries } = reportOf(team.map(({ scouted }) => scouted), foes);
  const has = (id: string) => worries.some((worry) => worry.id === id);
  const told = worries.filter(({ id }) => !(id === 'noSupport' && has('noHealer')) && !id.startsWith('coming')).sort((a, b) => rankOf(a.id) - rankOf(b.id));
  const [key, ...others] = jobs;
  const depends = key && others.length > 0 && others.every(({ member }) => fit(key.job, member) < ALONE);
  return [
    ...told.map(({ id, name, text }) => (id.startsWith('no') && id !== 'noHealer' && id !== 'noCover' ? text! : `${name}. ${text}`)).slice(0, 2),
    ...SORE.filter((axis) => axes[axis] <= HARDLY && isTrue(axis, team) && !(axis === 'staying' && has('noHealer'))).map((axis) => WEAK[axis]).slice(0, 1),
    ...(depends ? [`It hangs on ${nameOf(key.member)}. If that one falls, the idea falls with it.`] : []),
    strategy.price,
  ].slice(0, SHOWN.weaknesses);
}
const URGENT = ['fear', 'noHealer', 'noCover', 'behind'];
const rankOf = (id: string) => { const at = URGENT.findIndex((each) => id.startsWith(each)); return at < 0 ? URGENT.length : at; };

const joinable = ({ pool }: Pick<Crew, 'pool'>, team: Candidate[]) => pool.filter(({ reading }) => !team.some((member) => member.reading.setup.speciesId === reading.setup.speciesId));
function sharedFearsOf(team: Candidate[]): { element: Element; afraid: Candidate[] }[] {
  return ELEMENTS.map((element) => ({ element, afraid: team.filter((member) => fears(member, element)) })).filter(({ afraid }) => afraid.length > 1).sort((a, b) => b.afraid.length - a.afraid.length);
}
// Who beats it, and whom to bring then
export function countersOf({ strategy, jobs, shape: { team } }: Chosen, crew: Pick<Crew, 'pool' | 'fit'>): string[] {
  const others = joinable(crew, team);
  const placeOf = (member: Candidate) => jobs.find((each) => each.member === member)!;
  const [worst] = sharedFearsOf(team);
  const told: string[] = [];
  if (worst) {
    const leaves = worst.afraid.reduce((least, each) => (crew.fit(placeOf(each).job, each) < crew.fit(placeOf(least).job, least) ? each : least));
    const { job } = placeOf(leaves);
    const safe = others.filter((each) => !fears(each, worst.element));
    const joins = safe.length ? by(safe, (each) => crew.fit(job, each) + (covers(each, worst.element) ? 0.3 : 0)) : null;
    told.push(`Foes of ${worst.element}. They hurt ${listed(worst.afraid.map(nameOf))}.${joins ? ` Then ${nameOf(joins)} could stand in for ${nameOf(leaves)}.` : ''}`);
  }
  const able = others.filter((each) => !told[0]?.includes(nameOf(each)) && measureOf(strategy.beatenBy.bring, each) > 0);
  const helper = able.length ? by(able, (each) => crew.fit(strategy.beatenBy.bring, each)) : null;
  // Whoever is least missed, but never the heart of it
  const rest = jobs.slice(1);
  const last = rest.length ? rest.reduce((least, each) => (crew.fit(each.job, each.member) < crew.fit(least.job, least.member) ? each : least)).member : null;
  told.push(`${strategy.beatenBy.text}.${helper && last && jobs.length === TEAM_SIZE ? ` ${nameOf(helper)} for ${nameOf(last)} would help then.` : ''}`);
  return told;
}

export const commandsOf = ({ commands }: StrategyDef, known: CommandId[]): LineupView['commands'] =>
  commands.filter(({ id }) => known.includes(id)).slice(0, SHOWN.commands).map(({ id, why }) => ({ id, name: COMMANDS[id].name, why }));
