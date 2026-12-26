import type {
  CoverView, Element, LinkView, LookView, Role, ScoutRule, ShiftView, Stats, SuggestionView, SwapView, TalentId, TeamReport, TeamView, WeatherId, WorryView,
} from '@hollowtide/contracts';
import { duelSetup } from '../../content/duels.js';
import { TEAM_SIZE } from '../../content/economy.js';
import { defenceProfile, ELEMENTS, hurts } from '../../content/elements.js';
import { REACTIONS } from '../../content/reactions.js';
import { brings, type Cue } from '../../content/set-up.js';
import { oncePerKind, strikesOf } from '../../content/skills.js';
import { getSpecies } from '../../content/species.js';
import { giftsOf } from '../../content/talents.js';
import { WEATHERS } from '../../content/weather.js';
import type { CreatureRow } from '../../db/schema.js';
import { teamBonuses } from '../../engine/setup.js';
import { creatureStats, powerRating } from '../../engine/stats.js';
import type { UnitSetup } from '../../engine/types.js';
import { battleSetup } from './creature.js';
import { callsFor, CUES, gainOf, listed, teamView } from './team.js';

// Each foe is told by its elements
export type Foes = Element[][];
export interface Scouted { id: string; row: CreatureRow; setup: UnitSetup; power: number; strikes: Element[]; fears: Element[]; talents: TalentId[] }

const ROLES: Role[] = ['Tanker', 'Combat', 'Support'];
const FAR_BEHIND = 12;
const capital = (word: string) => word[0]!.toUpperCase() + word.slice(1);

const fearsAlone = oncePerKind(({ elements }) => defenceProfile(elements).weakTo);
const talentsAlone = oncePerKind((creature) => giftsOf(creature).talents);

export function scouted(row: CreatureRow, rule?: ScoutRule): Scouted {
  const setup = rule === 'even' ? { ...duelSetup(getSpecies(row.speciesId)), creatureId: row.id } : battleSetup(row);
  return { id: row.id, row, setup, power: powerRating(setup.stats), strikes: strikesOf(setup), fears: fearsAlone(setup), talents: talentsAlone(setup) };
}

const nameOf = ({ setup }: Scouted) => setup.name;
const total = (team: Scouted[], of: (member: Scouted) => number) => team.reduce((sum, member) => sum + of(member), 0);
const speedOf = (team: Scouted[]) => (team.length ? Math.round(total(team, ({ setup }) => setup.stats.spd) / team.length) : 0);
const elementsOf = (foes: Foes) => ELEMENTS.filter((element) => foes.some((foe) => foe.includes(element)));

const coversOf = (team: Scouted[], foes: Foes): CoverView[] =>
  (foes.length ? foes : ELEMENTS.map((element) => [element])).map((foe) => ({ foe, weakTo: defenceProfile(foe).weakTo, by: team.filter(({ strikes }) => strikes.some((element) => hurts(element, foe))).map(nameOf) }));

const fearsOf = (team: Scouted[]) => ELEMENTS
  .map((element) => ({ element, names: team.filter(({ fears }) => fears.includes(element)).map(nameOf) }))
  .filter(({ names }) => names.length > 0).sort((a, b) => b.names.length - a.names.length);

const talentsOf = (team: Scouted[]) => {
  const ids = [...new Set(team.flatMap(({ talents }) => talents))];
  return ids.map((id) => ({ id, names: team.filter(({ talents }) => talents.includes(id)).map(nameOf) }));
};

const MISSING: Record<Role, [name: string, text: string]> = {
  Tanker: ['No Tanker', 'Nobody stands in front.'],
  Combat: ['No Combat', 'Fights will take long.'],
  Support: ['No Support', 'Nobody looks after the others.'],
};
const worry = (id: string, icon: ShiftView['icon'], name: string, text: string | null, seek: WorryView['seek'] = null): WorryView => ({ id, kind: 'worry', icon, name, text, seek });

function worriesOf(team: Scouted[], foes: Foes): WorryView[] {
  const heals = team.some(({ talents }) => talents.includes('heals'));
  const coming = elementsOf(foes);
  const strongest = Math.max(...team.map(({ setup }) => setup.level));
  const uncovered = foes.length > 0 && coversOf(team, foes).every(({ by }) => by.length === 0);
  const shared = fearsOf(team).filter(({ names }) => names.length > 1);
  return [
    ...ROLES.filter((role) => !team.some(({ setup }) => setup.role === role)).map((role) => worry(`no${role}`, role, ...MISSING[role], { role })),
    ...(heals ? [] : [worry('noHealer', 'heals', 'Nobody here can heal', 'What is lost stays lost.', { talent: 'heals' })]),
    ...shared.filter(({ names }) => names.length === team.length).map(({ element }) => worry(`fear-${element}`, element, `All fear ${element}`, `Hits with ${element} hurt every one of them more.`)),
    ...shared.filter(({ element, names }) => coming.includes(element) && names.length < team.length)
      .map(({ element, names }) => worry(`coming-${element}`, element, `${capital(element)} is coming`, `It hurts ${listed(names)}.`)),
    ...(uncovered ? [worry('noCover', null, 'No strong hits here', 'Nobody hits the coming foes on a weak spot.')] : []),
    ...team.filter(({ setup }) => strongest - setup.level >= FAR_BEHIND)
      .map(({ id, setup }) => worry(`behind-${id}`, null, `${setup.name} is behind`, `${strongest - setup.level} levels less than the strongest.`)),
  ];
}

const FAR_ABOVE = 6;
interface Beyond { level?: number; roster: Scouted[] }
const isGiven = ({ setup, talents }: Scouted, { role, talent }: NonNullable<WorryView['seek']>) => (role ? setup.role === role : talents.includes(talent!));
// What nobody of theirs could change is no advice
function heeded(worries: WorryView[], roster: Scouted[]): WorryView[] {
  return worries.flatMap((each) => {
    if (!each.seek || roster.some((other) => isGiven(other, each.seek!))) return [each];
    return each.seek.role ? [] : [{ ...each, text: 'Nobody you have met can, so far.', seek: null }];
  });
}
function outmatched(team: Scouted[], level?: number): WorryView[] {
  const own = Math.round(total(team, ({ setup }) => setup.level) / team.length);
  return level && level - own >= FAR_ABOVE ? [worry('outmatched', null, `Level ${level} waits there`, `Your team is about level ${own}, so every hit will hurt more than it should.`)] : [];
}
export function preview(team: Scouted[], foes: Foes, { level, roster }: Beyond): TeamReport {
  const report = reportOf(team, foes);
  return { ...report, worries: [...(team.length ? outmatched(team, level) : []), ...heeded(report.worries, roster)] };
}

const RELIEF: Record<string, (icon: ShiftView['icon']) => string> = {
  noTanker: () => 'a Tanker in front', noCombat: () => 'somebody who strikes hard', noSupport: () => 'somebody to look after them', noHealer: () => 'somebody who heals',
  fear: (element) => `no shared fear of ${element}`, coming: (element) => `less to fear from ${element}`, noCover: () => 'strong hits', behind: () => 'nobody left behind',
};
const relieved = ({ id, icon }: WorryView): ShiftView => ({ id: `solved-${id}`, kind: 'worry', icon, name: capital(RELIEF[id.split('-')[0]!]!(icon)), text: null });

const setupsOf = (team: Scouted[]) => team.map(({ setup }) => setup);
const togetherOf = (team: Scouted[]): TeamView => (team.length ? teamView(setupsOf(team)) : { bonuses: [], bonds: [], gap: null });

export function reportOf(team: Scouted[], foes: Foes): TeamReport {
  return {
    ...togetherOf(team), covers: coversOf(team, foes), fears: fearsOf(team), talents: talentsOf(team),
    // Nobody is nagged about a team that is not finished
    worries: team.length < TEAM_SIZE ? [] : worriesOf(team, foes),
    power: total(team, ({ power }) => power), speed: speedOf(team),
  };
}

// Names whoever sets a combo off, and only others as partners
export function whoSets(from: string[], to: string[]) {
  const others = to.filter((name) => !from.includes(name));
  if (others.length) return `${listed(from)} with ${listed(others)}.`;
  return from.length === 1 && to.length ? `${from[0]} does it alone.` : `${listed(from)}.`;
}

// Everything good about a team, one entry each
function goodsOf({ bonuses, bonds, covers }: TeamReport, foes: Foes): ShiftView[] {
  return [
    ...bonuses.map((label): ShiftView => {
      const [name, text] = label.split(/: (.*)/);
      return { id: `bonus-${name}`, kind: 'bonus', icon: null, name: name!, text: text ? `${capital(text)}.` : null };
    }),
    ...bonds.map(({ id, kind, icon, name, from, to }): ShiftView => ({ id: `${kind}-${id}`, kind, icon, name, text: whoSets(from, to) })),
    ...(foes.length ? covers.filter(({ by }) => by.length > 0).map(({ foe, by }): ShiftView => (
      { id: `covers-${foe.join('.')}`, kind: 'covers', icon: foe[0]!, name: `Hits ${foe.join(' and ')} hard`, text: `${listed(by)}.` })) : []),
  ];
}

const without = (all: ShiftView[], others: ShiftView[]) => all.filter(({ id }) => !others.some((other) => other.id === id));

// A guess at how well a team does, only ever used as advice
const WORTH = { bond: 0.03, strong: 0.08, wary: 0.06, worry: 0.05 };
// Power with what the team gives each of them
function strengthOf(team: Scouted[]): number {
  if (!team.length) return 0;
  const { all, atk } = teamBonuses(setupsOf(team));
  return total(team, ({ setup: { stats } }) => powerRating({ hp: stats.hp * all, atk: stats.atk * all * atk, def: stats.def * all, spd: stats.spd * all }));
}
function guessOf(team: Scouted[], report: TeamReport, worries: WorryView[], foes: Foes): number {
  const share = (test: (member: Scouted, foe: Element[]) => boolean) => total(team, (member) => foes.filter((foe) => test(member, foe)).length) / Math.max(1, foes.length);
  const strong = share(({ strikes }, foe) => strikes.some((element) => hurts(element, foe)));
  const wary = share(({ fears }, foe) => foe.some((element) => fears.includes(element)));
  return strengthOf(team) * (1 + report.bonds.length * WORTH.bond + strong * WORTH.strong - wary * WORTH.wary - worries.length * WORTH.worry);
}

interface Weighed { team: Scouted[]; report: TeamReport; goods: ShiftView[]; worries: WorryView[]; guess: number }
function weighed(team: Scouted[], foes: Foes): Weighed {
  const [report, worries] = [reportOf(team, foes), worriesOf(team, foes)];
  return { team, report, goods: goodsOf(report, foes), worries, guess: guessOf(team, report, worries, foes) };
}

const EVEN = 0.02;
const COUNTED = 2;
// Names of abilities keep their capitals
const inside = ({ kind, name }: ShiftView) => (kind === 'worry' ? name[0]!.toLowerCase() + name.slice(1) : name.replace(/^Hits (.+) hard$/, 'hard hits on $1'));
function reasonOf({ gains, losses, power, leaves }: Omit<SwapView, 'why'>): string {
  const best = gains.slice(0, COUNTED).map(inside);
  const [worry, lost] = [losses.find(({ kind }) => kind === 'worry'), losses.find(({ kind }) => kind !== 'worry')];
  const cost = [...(lost ? [inside(lost)] : []), ...(power < 0 ? [`${-power} power`] : [])];
  const gained = [...best, ...(power > 0 && leaves ? [`${power} more power`] : [])];
  const told = [
    ...(gained.length ? [`Brings ${listed(gained)}${cost.length ? `, costs ${listed(cost)}` : ''}.`] : cost.length ? [`Costs ${listed(cost)}.`] : []),
    ...(worry ? [`But then: ${inside(worry)}.`] : []),
  ];
  return told.join(' ') || 'Changes little.';
}

function swapOf(now: Weighed, next: Scouted[], place: number, leaves: Scouted | null, foes: Foes): SwapView & { guess: number } {
  const then = weighed(next, foes);
  const change = {
    place, leaves: leaves && { id: leaves.id, name: nameOf(leaves) },
    gains: [...now.worries.filter(({ id }) => !then.worries.some((left) => left.id === id)).map(relieved), ...without(then.goods, now.goods)],
    losses: [...without(then.worries, now.worries), ...without(now.goods, then.goods)],
    power: then.report.power - now.report.power, speed: then.report.speed - now.report.speed,
  };
  const share = now.guess ? then.guess / now.guess - 1 : 1;
  const verdict = share > EVEN ? 'better' : share < -EVEN ? 'worse' : 'even';
  return { ...change, verdict, why: reasonOf({ ...change, verdict }), guess: then.guess };
}

// A twin only fits where its like stands now
function placesFor(look: Scouted, team: Scouted[]): number[] {
  const twin = team.findIndex(({ setup }) => setup.speciesId === look.setup.speciesId);
  if (twin >= 0) return [twin];
  return team.length < TEAM_SIZE ? [team.length] : team.map((_, index) => index);
}

const LEAVES: Record<Cue, string> = { burn: 'burns', poison: 'poisons', chill: 'chills', shock: 'shocks', sleep: 'puts foes to sleep', marked: 'marks foes' };
const NAMED = 3;

type Company = Pick<Question, 'team' | 'roster'>;

// What it could set off, with whoever completes it
function linksOf(look: Scouted, { team, roster }: Company): LinkView[] {
  const mine = CUES.filter((cue) => brings(cue, look.setup));
  const link = (part: Pick<LinkView, 'id' | 'kind' | 'icon' | 'name' | 'text'>, alone: boolean, completes: (other: UnitSetup) => boolean): LinkView[] => {
    const names = (all: Scouted[]) => [...new Set(all.filter((other) => other.setup.speciesId !== look.setup.speciesId && completes(other.setup)).map(nameOf))];
    const mates = names(team);
    const others = names(roster).filter((name) => !mates.includes(name));
    return alone || mates.length + others.length ? [{ ...part, alone, team: mates, roster: others.slice(0, NAMED), more: Math.max(0, others.length - NAMED) }] : [];
  };
  const reactions = Object.values(REACTIONS).flatMap(({ id, name, status, trigger, description }) => {
    const [leaves, sets] = [mine.includes(status), look.setup.elements.includes(trigger)];
    if (!leaves && !sets) return [];
    const text = leaves ? `It ${LEAVES[status]}, a hit with ${trigger} sets that off: ${description}.` : `Its ${trigger} hits set off a foe with ${status}: ${description}.`;
    return link({ id, kind: 'reaction', icon: id, name, text }, leaves && sets, (other) => (leaves && other.elements.includes(trigger)) || (sets && brings(status, other)));
  });
  const gains = CUES.flatMap((cue) => {
    const own = gainOf(cue, look.setup);
    return [
      ...(own ? link({ id: `uses-${cue}`, kind: 'gain', icon: cue, name: own.name, text: `${own.description}.` }, mine.includes(cue), (other) => brings(cue, other)) : []),
      ...(mine.includes(cue) ? link({ id: `feeds-${cue}`, kind: 'gain', icon: cue, name: `Feeds on ${cue === 'marked' ? 'marks' : cue}`, text: `It ${LEAVES[cue]}, and these make more of it.` }, false, (other) => gainOf(cue, other) !== null) : []),
    ];
  });
  const weathers = (Object.keys(WEATHERS) as WeatherId[]).flatMap((id) => {
    const { name, elements } = WEATHERS[id];
    const [calls, likes] = [callsFor(id, look.setup), elements.some((element) => look.setup.elements.includes(element))];
    if (!calls && !likes) return [];
    const text = calls ? `It brings the weather in which ${elements.join(' and ')} hit harder.` : 'It hits harder in this weather, if somebody brings it.';
    return link({ id, kind: 'weather', icon: id, name, text }, calls && likes, (other) => (calls && elements.some((element) => other.elements.includes(element))) || (likes && callsFor(id, other)));
  });
  // What works with the team comes first
  return [...reactions, ...gains, ...weathers].sort((a, b) => b.team.length - a.team.length);
}

function bestAt(level: number, roster: Scouted[], rule?: ScoutRule): Stats {
  const all = roster.map(({ row, setup }) => (rule === 'even' ? setup.stats : creatureStats(getSpecies(row.speciesId), level, row.star, row.temperament)));
  const top = (key: keyof Stats) => Math.max(...all.map((stats) => stats[key]));
  return { hp: top('hp'), atk: top('atk'), def: top('def'), spd: top('spd') };
}

export interface Question { team: Scouted[]; roster: Scouted[]; foes: Foes; rule?: ScoutRule }

function lookAt(look: Scouted, { team, foes }: Question, now: Weighed): Omit<LookView, 'links' | 'numbers'> {
  const inTeam = team.findIndex(({ id }) => id === look.id);
  const at = (place: number) => team.map((member, index) => (index === place ? look : member));
  const swaps = inTeam >= 0
    ? [swapOf(now, team.filter((member) => member !== look), inTeam, look, foes)]
    : placesFor(look, team).map((place) => swapOf(now, place < team.length ? at(place) : [...team, look], place, team[place] ?? null, foes));
  const top = Math.max(...swaps.map(({ guess }) => guess));
  const best = inTeam >= 0 ? null : swaps.findIndex(({ guess }) => guess === top);
  const chosen = best === null ? null : swaps[best]!;
  return {
    id: look.id,
    strong: elementsOf(foes.filter((foe) => look.strikes.some((element) => hurts(element, foe)))),
    wary: elementsOf(foes).filter((element) => look.fears.includes(element)),
    fits: team.length > 0 && chosen !== null && chosen.verdict === 'better' && chosen.gains.length > chosen.losses.length,
    swaps: swaps.map(({ guess: _, ...swap }) => swap), best,
  };
}

export function scoutLooks(looks: Scouted[], question: Question): LookView[] {
  const { team, roster, foes, rule } = question;
  const now = weighed(team, foes);
  const company = { team, roster: [...roster].sort((a, b) => b.power - a.power) };
  const best = new Map([...new Set(looks.map(({ setup }) => setup.level))].map((level) => [level, bestAt(level, roster, rule)]));
  return looks.map((look) => ({
    ...lookAt(look, question, now),
    numbers: { level: look.setup.level, stats: look.setup.stats, power: look.power, best: best.get(look.setup.level)! },
    links: linksOf(look, company),
  }));
}

export const isStrong = ({ strikes }: Scouted, foes: Foes) => foes.some((foe) => strikes.some((element) => hurts(element, foe)));
export function fittingIds(question: Question): Set<string> {
  const now = weighed(question.team, question.foes);
  return new Set(question.roster.filter((each) => lookAt(each, question, now).fits).map(({ id }) => id));
}

const PER_ROLE = 7;
// One of each role where there is one, judged like a swap
export function suggestTeam({ roster, foes }: Omit<Question, 'team'>): SuggestionView {
  const alone = new Map(roster.map((each) => [each.id, weighed([each], foes).guess]));
  const byWorth = [...roster].sort((a, b) => alone.get(b.id)! - alone.get(a.id)!);
  const pools = ROLES.map((role) => byWorth.filter(({ setup }) => setup.role === role).slice(0, PER_ROLE)).filter(({ length }) => length > 0);
  const trios = pools.reduce<Scouted[][]>((made, pool) => made.flatMap((trio) => pool.map((each) => [...trio, each])), [[]]);
  // Too few roles leave a place for whoever is next
  const whole = trios.map((trio) => byWorth.reduce((all, each) => (all.length < TEAM_SIZE && !all.some(({ setup }) => setup.speciesId === each.setup.speciesId) ? [...all, each] : all), trio));
  const [best] = whole.map((trio) => weighed(trio, foes)).sort((a, b) => b.guess - a.guess);
  if (!best?.team.length) return { creatureIds: [], text: 'There is nobody to choose from yet.' };
  const { team, report } = best;
  const help = [...new Set([...report.bonuses.map((label) => label.split(': ')[0]!), ...report.bonds.map(({ name }) => name)])].slice(0, 3);
  const covered = report.covers.filter(({ by }) => by.length > 0).length;
  return {
    creatureIds: team.map(({ id }) => id),
    text: [
      new Set(team.map(({ setup }) => setup.role)).size === TEAM_SIZE ? 'One of each role, and strong ones.' : 'The strongest you have for this.',
      ...(foes.length && covered ? [covered === foes.length ? 'They hit everything here on a weak spot.' : `They hit ${covered} of ${foes.length} kinds here on a weak spot.`] : []),
      ...(help.length ? [`Together they have ${listed(help)}.`] : []),
      ...(team.length === TEAM_SIZE && !report.worries.some(({ id }) => id.startsWith('fear')) ? ['No element hurts all of them.'] : []),
    ].join(' '),
  };
}
