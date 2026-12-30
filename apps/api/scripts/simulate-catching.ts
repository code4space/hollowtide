import type { AffinityRank, Element, MasteryRank, NatureId, PlaceId, Tier } from '@hollowtide/contracts';
import { attemptsFor, CHARMS, favouredOn, MANNERS, TIERS, TRAIL_TRUST } from '../src/content/capture.js';
import { natureOf } from '../src/content/companions.js';
import { grownLevelOf, onlyIn, PATIENCE, passingAt, placeNamed, PLACES, poolByTier, poolOf } from '../src/content/places.js';
import { SPECIES, youngest, type Species } from '../src/content/species.js';
import { drawApproach, glowOfKin, judgeTouches, qualityOf, steadyTouches, type Setting } from '../src/modules/gacha/approach.js';
import { offerChance, publishedOdds, rollEncounter, type Meet, type Search } from '../src/modules/gacha/odds.js';
import { HANDS, touchesOf, type Hands } from './touches.js';

// npm run sim:catching -- [hands|hollows|kin|career|all] [runs]
const [part = 'all', runs = '4000'] = process.argv.slice(2);
const RUNS = Number(runs);
const NATURES = Object.keys(MANNERS) as NatureId[];
// A player in the middle of the game, with everyday bait
const KINDS = 10;
const HOME: Setting = { place: 'glade', kinGlow: 1 };

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const middle = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]!;
const many = <T>(count: number, make: (i: number) => T) => Array.from({ length: count }, (_, i) => make(i));
const attemptsAt = (place: PlaceId, tier: Tier) => attemptsFor(tier) + (placeNamed(place).habit.id === 'patience' ? PATIENCE : 0);

// Mate is the first mate, who is always Good
type Hand = Hands | 'mate';
const EVERY_HAND: Record<string, Hand> = { ...HANDS, mate: 'mate' };
function offerOnce(hand: Hand, meet: Meet, nature: NatureId, setting: Setting) {
  const approach = drawApproach(Math.random, 'reed', meet.tier, nature, setting);
  const quality = qualityOf(hand === 'mate' ? steadyTouches(approach) : judgeTouches(approach, touchesOf(approach, hand)), 'reed');
  return { quality, chance: offerChance(meet, 'reed', quality), seconds: approach.length / 1000 };
}

// Mean quality, chance of the first try, and of all tries together
function play(tier: Tier, hand: Hand, setting = HOME, about: Partial<Meet> = {}) {
  const total = { quality: 0, first: 0, end: 0, seconds: 0 };
  for (let run = 0; run < RUNS; run++) {
    let gone = 1;
    for (let trust = 0; trust < attemptsAt(setting.place, tier); trust++) {
      const { quality, chance, seconds } = offerOnce(hand, { tier, trust, kinds: KINDS, company: false, kin: null, ...about }, NATURES[run % NATURES.length]!, setting);
      gone *= 1 - chance / 100;
      if (!trust) { total.quality += quality; total.first += chance; total.seconds += seconds; }
    }
    total.end += 100 * (1 - gone);
  }
  return Object.fromEntries(Object.entries(total).map(([key, sum]) => [key, sum / RUNS])) as typeof total;
}

function showHands() {
  for (const { id: place, name } of PLACES) {
    console.log(`\n${name}: quality, first try, in the end. ${KINDS} kinds, Reed`);
    for (const [label, hand] of Object.entries(EVERY_HAND)) {
      console.log(label.padEnd(10), TIERS.map((tier) => { const { quality, first, end } = play(tier, hand, { place, kinGlow: 1 }); return `T${tier} ${(quality * 100).toFixed(0)} ${first.toFixed(1)}% ${end.toFixed(1)}%`; }).join('   '));
    }
    console.log('seconds'.padEnd(10), TIERS.map((tier) => `T${tier} ${play(tier, 'mate', { place, kinGlow: 1 }).seconds.toFixed(1)}`).join('   '));
  }
}

const EVERYBODY: ReadonlySet<number> = new Set(SPECIES.map(({ id }) => id));
const about = (over: Partial<Search>): Search => ({ place: 'glade', drawsSinceRare: 0, kinds: 60, befriended: EVERYBODY, favoured: [], passing: null, lens: null, trails: [], ...over });
// Searches until somebody of this kind has joined, by good hands with Reed
function until(species: Species, over: Partial<Search>): number {
  const [search, hand] = [about(over), HANDS.good!];
  for (let at = 1, since = 0; ; at++) {
    const found = rollEncounter(Math.random, { ...search, drawsSinceRare: since });
    since = found.drawsSinceRare;
    if (found.species !== species && found.other !== species) continue;
    for (let trust = 0; trust < attemptsAt(search.place, species.tier); trust++) {
      const { chance } = offerOnce(hand, { tier: species.tier, trust, kinds: search.kinds, company: false, kin: null }, natureOf(species) ?? 'curious', { place: search.place, kinGlow: 1 });
      if (Math.random() * 100 < chance) return at;
    }
  }
}
function showHollows() {
  for (const { id: place, name, encounter, grown } of publishedOdds().places) {
    const found = many(RUNS * 25, () => rollEncounter(Math.random, about({ place })));
    const later = found.filter(({ grownLevel }) => grownLevel !== null);
    const plain = found.filter(({ grownLevel }) => grownLevel === null);
    console.log(`\n${name}: drawn (published)`);
    console.log(encounter.map(({ tier, chance }) => `T${tier} ${((100 * plain.filter(({ species }) => species.tier === tier).length) / plain.length).toFixed(2)}% (${chance})`).join('   '));
    console.log(`grown ${((100 * later.length) / found.length).toFixed(2)}% (${grown.chance}), last forms ${((100 * later.filter(({ species }) => species.grown).length) / later.length).toFixed(0)}% of them (${grown.last}), levels ${[...new Set(later.map(({ species }) => grownLevelOf(species)!))].sort((a, b) => a - b).join(' ')}`);
    console.log('searches until a named kind joins: median, once it is a new face, is passing, or is under the lens');
    for (const [tier, pool] of [...poolByTier(place)].sort(([a], [b]) => a - b)) {
      // Whoever lives nowhere else is the one people wait for
      const species = pool.find(onlyIn) ?? pool[0]!;
      const cell = (over: Partial<Search>) => middle(many(Math.min(RUNS, 300), () => until(species, { place, ...over })));
      const element = placeNamed(place).elements.find((each) => species.elements.includes(each));
      const cells = [cell({}), cell({ befriended: new Set() }), tier < 8 ? cell({ passing: species }) : '-', placeNamed(place).habit.id === 'lens' && element ? cell({ lens: element }) : '-'];
      console.log(`  T${tier} ${species.name}`.padEnd(20), cells.map((value) => String(value).padStart(5)).join(' '));
    }
  }
}

// How a friend of the family changes a duplicate
function showKin() {
  const families: [string, AffinityRank | null, MasteryRank][] = [['nobody', null, 0], ['a friend', 0, 0], ['close', 3, 1], ['Soulbound', 5, 1]];
  for (const name of ['beginner', 'good', 'flawless', 'mate']) {
    console.log(`\n${name} hands at the Reed Hollow: first try, in the end. 60 kinds, Reed`);
    for (const [label, kin, mastery] of families) {
      console.log(label.padEnd(10), TIERS.map((tier) => { const { first, end } = play(tier, EVERY_HAND[name]!, { place: 'glade', kinGlow: glowOfKin(kin, mastery) }, { kin, kinds: 60 }); return `T${tier} ${first.toFixed(1)}% ${end.toFixed(1)}%`; }).join('   '));
    }
  }
  const dearest: Meet = { tier: 8, trust: 0, kinds: 90, company: true, kin: 5 };
  console.log(`\nTier 8 with everything, flawless: ${CHARMS.map((charm) => `${charm} ${offerChance(dearest, charm, 1)}%`).join('  ')}, last attempt after a trail with Reed ${offerChance({ ...dearest, trust: TRAIL_TRUST + attemptsAt('glade', 8) - 1 }, 'reed', 1)}%`);
}

// When the hollows open is what the bots needed
const CAREER = { searches: 410, long: 1500, perDay: 12, opens: { glade: 0, stair: 45, orrery: 100 } as Record<PlaceId, number> };
interface Life { at: Map<number, number>; searches: number; bait: number; escapes: number; duplicates: number }
// Raises somebody after so many searches, or never
interface Habits { lens: boolean; passing: boolean; raises: number; hollows: PlaceId[] }
const EVERYTHING: Habits = { lens: true, passing: true, raises: 10, hollows: ['glade', 'stair', 'orrery'] };

function career(searches: number, { lens, passing, raises, hollows }: Habits): Life {
  const kin = new Set([SPECIES.find(({ name }) => name === 'Brinepup')!.id]);
  const echoes = new Map<number, number>();
  const life: Life = { at: new Map(), searches, bait: 0, escapes: 0, duplicates: 0 };
  let trails: Species[] = [];
  let since = 0;
  const join = ({ id }: Species, at: number) => { kin.add(id); if (!life.at.has(kin.size)) life.at.set(kin.size, at); };
  const missing = (place: PlaceId, element?: Element) => poolOf(place).filter(({ id, elements }) => !kin.has(id) && (!element || elements.includes(element))).length;
  const bestLens = () => placeNamed('orrery').elements.reduce((best, element) => (missing('orrery', element) > missing('orrery', best) ? element : best));
  const isFamily = (species: Species) => SPECIES.some((other) => kin.has(other.id) && youngest(other) === youngest(species));

  for (let at = 1; at <= searches; at++) {
    const open = hollows.filter((place) => at > CAREER.opens[place]);
    // Goes where most is missing, and plays the others too
    const place = at % 2 ? open[at % open.length]! : open.reduce((best, each) => (missing(each) / poolOf(each).length > missing(best) / poolOf(best).length ? each : best));
    const day = Math.floor(at / CAREER.perDay);
    const { species: first, other, trail, drawsSinceRare } = rollEncounter(Math.random, {
      place, drawsSinceRare: since, kinds: kin.size, befriended: kin, favoured: favouredOn(day), passing: passing ? passingAt(place, Math.floor(day / 7)) : null,
      lens: lens && place === 'orrery' ? bestLens() : null, trails: trails.filter((species) => poolOf(place).includes(species)),
    });
    since = drawsSinceRare;
    const species = other && kin.has(first.id) && !kin.has(other.id) ? other : first;
    const family = youngest(species).id;
    const known = isFamily(species);
    const setting: Setting = { place, kinGlow: glowOfKin(known ? 0 : null, (echoes.get(family) ?? 0) >= 2 ? 1 : 0) };
    const trust = trail && species === first ? TRAIL_TRUST : 0;
    let joined = false;
    for (let tries = 0; tries < attemptsAt(place, species.tier) && !joined; tries++) {
      life.bait += 1;
      const { chance } = offerOnce(HANDS.good!, { tier: species.tier, trust: trust + tries, kinds: kin.size, company: false, kin: known ? 0 : null }, natureOf(species) ?? 'curious', setting);
      joined = Math.random() * 100 < chance;
    }
    if (joined) {
      if (kin.has(species.id)) { life.duplicates += 1; echoes.set(family, (echoes.get(family) ?? 0) + 2); }
      join(species, at);
      trails = trails.filter((lost) => lost !== species);
    } else { life.escapes += 1; if (species.evolvesFrom === null && !trails.includes(species)) trails.push(species); }
    if (at % raises === 0) {
      const next = SPECIES.filter(({ id, evolvesFrom, source }) => source !== 'mission' && !kin.has(id) && evolvesFrom !== null && kin.has(evolvesFrom));
      if (next.length) join(next[Math.floor(Math.random() * next.length)]!, at);
    }
  }
  return life;
}
function showCareer() {
  const players: [string, Habits][] = [
    ['all three hollows', EVERYTHING], ['no lens', { ...EVERYTHING, lens: false }], ['no passage', { ...EVERYTHING, passing: false }],
    ['raises half as much', { ...EVERYTHING, raises: 20 }], ['never raises', { ...EVERYTHING, raises: Infinity }], ['never, no lens', { ...EVERYTHING, raises: Infinity, lens: false }], ['never, no passage', { ...EVERYTHING, raises: Infinity, passing: false }], ['stays at the reeds', { ...EVERYTHING, hollows: ['glade'] }],
  ];
  const lives = Math.max(20, Math.round(RUNS / 40));
  console.log(`\n${lives} careers each, good hands, Reed only. Somebody is raised every ${EVERYTHING.raises} searches. Median searches until so many kinds, then after ${CAREER.searches} searches`);
  for (const [label, habits] of players) {
    const all = many(lives, () => career(CAREER.long, habits));
    const reach = (kinds: number) => { const at = middle(all.map((life) => life.at.get(kinds) ?? Infinity)); return `${kinds}: ${at === Infinity ? `over ${CAREER.long}` : at}`; };
    const short = many(lives, () => career(CAREER.searches, habits));
    const each = (value: (life: Life) => number) => mean(short.map(value));
    console.log(label.padEnd(20), [6, 14, 24, 40, 50, 60, 90].map((kinds) => reach(kinds).padEnd(14)).join(''),
      `${each(({ at }) => Math.max(...at.keys())).toFixed(0)} kinds, ${each(({ bait }) => bait / CAREER.searches).toFixed(2)} bait a search, ${each(({ escapes }) => escapes).toFixed(0)} escapes, ${each(({ duplicates }) => duplicates).toFixed(0)} duplicates`);
  }
}

const PARTS: Record<string, () => void> = { hands: showHands, hollows: showHollows, kin: showKin, career: showCareer };
for (const [name, show] of Object.entries(PARTS)) if (part === 'all' || part === name) show();
