import type { SynergyView } from '@hollowtide/contracts';
import type { Cue } from '../../../content/set-up.js';
import { TRAITS } from '../../../content/traits.js';
import { WEATHERS } from '../../../content/weather.js';
import { teamBonuses } from '../../../engine/setup.js';
import { gainOf } from '../team.js';
import { callerOf, capital, leaverOf, strikerIn, takerOf, waiterOf } from './deeds.js';
import { LINKS, type LinkDef } from './links.js';
import type { Sense } from './senses.js';
import { linkAt, type Candidate } from './shape.js';

// One of them begins it, the other makes something of it
export interface Found { link: LinkDef; worth: number; giver: Candidate; taker: Candidate }
const NOTICED = 0.004;
export const nameOf = ({ reading }: Candidate) => reading.setup.name;

function pairOf(team: Candidate[], index: number): Pick<Found, 'giver' | 'taker'> | null {
  const by = (key: 'brings' | 'takes') => team.filter(({ ties }) => ties[index]![key] > 0).sort((a, b) => b.ties[index]![key] - a.ties[index]![key]);
  const [givers, takers] = [by('brings'), by('takes')];
  // Two of them make a better story than one alone
  for (const taker of takers) { const giver = givers.find((each) => each !== taker); if (giver) return { giver, taker }; }
  return givers[0] && takers[0] ? { giver: givers[0], taker: takers[0] } : null;
}
export function foundIn(team: Candidate[]): Found[] {
  return LINKS.flatMap((link, index): Found[] => {
    const worth = linkAt(team, index);
    const pair = worth > NOTICED ? pairOf(team, index) : null;
    return pair ? [{ link, worth, ...pair }] : [];
  }).sort((a, b) => b.worth - a.worth);
}

const LEFT: Record<Cue, string> = { burn: 'burn', poison: 'poison', chill: 'chill', shock: 'shock', sleep: 'sleep', marked: 'mark' };
export const strikeOf = ({ reading }: Candidate, elements: Parameters<typeof strikerIn>[1]) => strikerIn(reading, elements);

// Told once for the whole team
export function synergyOf({ link, giver, taker }: Found): SynergyView {
  const [from, to] = [nameOf(giver), nameOf(taker)];
  const who = [...new Set([giver.id, taker.id])];
  const alone = giver === taker;
  switch (link.kind) {
    case 'reaction': {
      const { name, status, trigger, description } = link.reaction;
      const strike = strikeOf(taker, [trigger]);
      const start = alone ? `${from} leaves the ${LEFT[status]} with ${leaverOf(giver.reading, status)} and sets it off by itself`
        : `${strike ? `${to}'s ${strike}` : `Every ${trigger} hit of ${to}`} sets off the ${LEFT[status]} that ${from}'s ${leaverOf(giver.reading, status)} leaves`;
      return { kind: 'reaction', icon: link.id, name, text: `${start}: ${lower(description)}.`, who };
    }
    case 'gain': {
      const gain = gainOf(link.id, taker.reading.setup)!;
      return { kind: 'gain', icon: link.id, name: gain.name, text: `${gain.description}. ${alone ? `${from} sees to that alone` : `${from} sees to that`}, with ${leaverOf(giver.reading, link.id)}.`, who };
    }
    case 'weather': {
      const { name, elements } = WEATHERS[link.id];
      const strike = strikeOf(taker, elements);
      const rest = alone ? 'and nobody likes it better than itself' : strike ? `and ${to}'s ${strike} hits harder in it` : `and ${to} does better in it`;
      return { kind: 'weather', icon: link.id, name, text: `${from} brings it with ${callerOf(giver.reading, link.id)}, ${rest}.`, who };
    }
    case 'drawn':
      return { kind: 'trait', icon: null, name: waiterOf(taker.reading), text: alone ? `${from} draws their eyes, and hits harder for it.` : `While ${from} has all their eyes, ${to} lands this harder.`, who };
  }
}
const lower = (text: string) => (/^[A-Z][a-z]/.test(text) ? text[0]!.toLowerCase() + text.slice(1) : text);

// The same from where one of them stands, null if it has no part in it
export function partIn({ link, giver, taker }: Found, member: Candidate): string | null {
  if (giver === taker || (member !== giver && member !== taker)) return null;
  const [gives, from, to] = [member === giver, nameOf(giver), nameOf(taker)];
  switch (link.kind) {
    case 'reaction': {
      const leaver = leaverOf(giver.reading, link.reaction.status);
      if (gives) return `${leaver} leaves the ${LEFT[link.reaction.status]} that ${to} sets off.`;
      return `${strikeOf(taker, [link.reaction.trigger]) ?? 'Every hit'} sets off what ${from}'s ${leaver} leaves.`;
    }
    case 'gain':
      return gives ? `${leaverOf(giver.reading, link.id)} is what ${to}'s ${takerOf(taker.reading, link.id)} waits for.` : `${takerOf(taker.reading, link.id)} does more once ${from} has used ${leaverOf(giver.reading, link.id)}.`;
    case 'weather': {
      const { name, elements } = WEATHERS[link.id];
      const strike = strikeOf(taker, elements);
      if (gives) return strike ? `${to}'s ${strike} hits harder in the ${name} it brings.` : `${to} does better in the ${name} it brings.`;
      return `${strike ?? 'Everything it does'} hits harder in the ${name} that ${from} brings.`;
    }
    case 'drawn':
      return gives ? `Meanwhile nobody watches ${to}, and ${waiterOf(taker.reading)} lands harder.` : `${waiterOf(taker.reading)} lands harder while ${from} has all their eyes.`;
  }
}

const FOR_OTHERS: Sense[] = ['momentum', 'heal', 'shield', 'weaken', 'spur', 'tempo'];
const traitsFor = (team: Candidate[]): SynergyView[] => team.flatMap(({ id, reading }) => {
  const { name, description } = TRAITS[reading.setup.kit];
  return FOR_OTHERS.some((sense) => (reading.trait[sense] ?? 0) > 0) ? [{ kind: 'trait' as const, icon: null, name, text: `${reading.setup.name}: ${description}.`, who: [id] }] : [];
});
const bonusesFor = (team: Candidate[]): SynergyView[] => teamBonuses(team.map(({ reading }) => reading.setup)).labels.map((label) => {
  const [name, text] = label.split(/: (.*)/);
  return { kind: 'bonus', icon: null, name: name!, text: `${capital(text ?? name!)}.`, who: team.map(({ id }) => id) };
});

const SHOWN = { links: 4, traits: 2 };
// Relatives share a trait, and links an ability
const toldOnce = (all: SynergyView[], before: SynergyView[] = []) => all.filter(({ name }, i) => all.findIndex((other) => other.name === name) === i && !before.some((other) => other.name === name));
export function synergiesOf(team: Candidate[], found: Found[]): SynergyView[] {
  const links = toldOnce(found.map(synergyOf)).slice(0, SHOWN.links);
  return [...links, ...toldOnce(traitsFor(team), links).slice(0, SHOWN.traits), ...bonusesFor(team)];
}
