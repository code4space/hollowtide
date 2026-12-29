import type { AxisId, Element } from '@hollowtide/contracts';
import { effectiveness, ELEMENTS, hurts } from '../../../content/elements.js';
import type { CreatureRow } from '../../../db/schema.js';
import { teamBonuses } from '../../../engine/setup.js';
import type { Foes, Scouted } from '../scout.js';
import { LINKS, tiesOf, worthOf, type Tie } from './links.js';
import { damageIn, totalOf, ULTIMATE_EVERY, type Reader, type Reading } from './reading.js';

type Parts = [
  force: number, bulk: number, toughness: number, speed: number, opening: number, sweep: number, lasting: number, care: number, armour: number, draw: number,
  hold: number, weaken: number, open: number, spur: number, tempo: number, momentum: number,
];
// One creature with everything that many teams ask of it
export interface Candidate {
  id: string; row: CreatureRow; scouted: Scouted; reading: Reading; ties: Tie[];
  // What simply adds up in a team, see partsOf
  parts: Parts; ultimate: number;
  // One bit for each element
  covers: number; fears: number;
  // Against the foes at hand, one means nothing special
  hitting: number; suffering: number;
}
export const AXES: AxisId[] = ['burst', 'staying', 'control', 'tempo', 'reach', 'momentum'];
export interface Shape {
  team: Candidate[];
  // How well it should do in any fight, a usual team is zero
  might: number;
  axes: Record<AxisId, number>;
  // Extra damage by what they do for each other
  links: number; weather: number;
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const bitsOf = (test: (element: Element) => boolean) => ELEMENTS.reduce((bits, element, i) => (test(element) ? bits | (1 << i) : bits), 0);
const countOf = (bits: number) => { let count = 0; for (let left = bits; left; left &= left - 1) count += 1; return count; };
const ALL_BITS = bitsOf(() => true);
const has = (bits: number, element: Element) => (bits & (1 << ELEMENTS.indexOf(element))) !== 0;
export const covers = (member: Pick<Candidate, 'covers'>, element: Element) => has(member.covers, element);
export const fears = (member: Pick<Candidate, 'fears'>, element: Element) => has(member.fears, element);

type Match = Pick<Candidate, 'hitting' | 'suffering'>;
function matchOf({ hits }: Reading, elements: Element[], foes: Foes): Match {
  if (!foes.length) return { hitting: 1, suffering: 1 };
  const struck = Object.entries(hits) as [Element, { damage: number }][];
  const all = struck.reduce((sum, [, { damage }]) => sum + damage, 0);
  return {
    hitting: all ? struck.reduce((sum, [element, { damage }]) => sum + damage * mean(foes.map((foe) => effectiveness(element, foe))), 0) / all : 1,
    suffering: mean(foes.map((foe) => mean(foe.map((element) => effectiveness(element, elements))))),
  };
}
const OPENING_MOVES = 2;
function partsOf({ each, ultimate, bulk, speed, moves }: Reading, { hitting, suffering }: Match): Parts {
  const blows = moves.map(({ worth }) => damageIn(worth)).sort((a, b) => b - a).slice(0, OPENING_MOVES);
  const force = (each.strike + each.sweep / 2 + damageIn(ultimate.worth) / ULTIMATE_EVERY) * hitting;
  return [
    force, bulk, bulk / suffering, speed, blows.reduce((sum, blow) => sum + blow, 0), each.sweep, each.lasting, each.heal + each.shield, each.armour, each.draw,
    each.hold, each.weaken, each.open, each.spur, each.tempo, each.momentum,
  ];
}

export function candidate(scouted: Scouted, read: Reader, foes: Foes): Candidate {
  const reading = read(scouted.setup);
  const match = matchOf(reading, scouted.setup.elements, foes);
  let ties: Tie[] | undefined;
  return {
    id: scouted.id, row: scouted.row, scouted, reading, ...match, parts: partsOf(reading, match), ultimate: totalOf(reading.ultimate.worth),
    get ties() { return (ties ??= tiesOf(reading)); },
    covers: bitsOf((element) => scouted.strikes.some((strike) => hurts(strike, [element]))), fears: bitsOf((element) => scouted.fears.includes(element)),
  };
}

// From many fights of the simulator, in shares of all health left at the end
const WORTH = {
  all: 2.7, atk: 1.25, force: 0.27, toughness: 0.28, lasting: 0.34, care: 0.34, armour: 0.25, draw: 0.05, hold: 0.08, tempo: 1.3, momentum: 1.12, speed: 0.32, links: 0.37, weather: 0.35,
  covers: 0.004, sharedFear: 0.04,
};
const USUAL = { might: 1.33, bulk: 17, speed: 0.75 };
const LEAST_FORCE = 0.02;

function addUp(team: Candidate[]): Parts {
  const total = team[0]!.parts.slice() as Parts;
  for (let member = 1; member < team.length; member++) for (let i = 0; i < total.length; i++) total[i]! += team[member]!.parts[i]!;
  return total;
}
export function linkAt(team: Candidate[], index: number): number {
  const total = { brings: 0, rate: 0, takes: 0 };
  for (const { ties } of team) { const tie = ties[index]!; total.brings += tie.brings; total.rate += tie.rate; total.takes += tie.takes; }
  return worthOf(LINKS[index]!, total);
}

export function axesOf(team: Candidate[], [, bulk, , speeds, opening, sweep, , care, armour, draw, hold, weaken, open, spur, tempo, momentum] = addUp(team)): Record<AxisId, number> {
  const speed = speeds / team.length;
  const [first = 0, second = 0] = team.map(({ ultimate }) => ultimate).sort((a, b) => b - a);
  return {
    burst: (opening + spur + first / 2) * speed,
    staying: (bulk / USUAL.bulk) * (1 + 1.4 * care + armour + draw),
    control: hold * 2.5 + weaken + open / 4,
    tempo: speed - USUAL.speed + tempo * 3,
    reach: sweep * 2 + countOf(team.reduce((bits, { covers }) => bits | covers, 0)) / ELEMENTS.length,
    momentum: (1 + momentum * 8) * (first + second / 2),
  };
}

export function shapeOf(team: Candidate[]): Shape {
  const parts = addUp(team);
  const [force, , toughness, speeds, , , lasting, care, armour, draw, hold, , , , tempo, momentum] = parts;
  let [links, weather, covered, feared] = [0, 0, 0, ALL_BITS];
  for (let index = 0; index < LINKS.length; index++) {
    if (LINKS[index]!.kind === 'weather') weather += linkAt(team, index); else links += linkAt(team, index);
  }
  for (const member of team) { covered |= member.covers; feared &= member.fears; }
  const { all, atk } = teamBonuses(team.map(({ scouted }) => scouted.setup));
  return {
    team, links, weather, axes: axesOf(team, parts),
    might: WORTH.all * Math.log(all) + WORTH.atk * Math.log(atk) + WORTH.force * Math.log(Math.max(LEAST_FORCE, force)) + WORTH.toughness * Math.log(toughness / USUAL.bulk)
      + WORTH.lasting * lasting + WORTH.care * Math.sqrt(care) + WORTH.armour * armour + WORTH.draw * draw + WORTH.hold * hold + WORTH.tempo * tempo
      + WORTH.momentum * momentum + WORTH.speed * speeds + WORTH.links * links + WORTH.weather * weather + WORTH.covers * countOf(covered) - (team.length > 1 ? WORTH.sharedFear * countOf(feared) : 0) - USUAL.might,
  };
}
