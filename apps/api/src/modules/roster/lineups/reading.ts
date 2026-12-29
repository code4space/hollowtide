import type { Element, SkillTarget, WeatherId } from '@hollowtide/contracts';
import { unfolded, type Receiver, type SkillEffect } from '../../../content/effects.js';
import { effectiveness } from '../../../content/elements.js';
import { leaves, type Cue } from '../../../content/set-up.js';
import { boostAt } from '../../../content/ranks.js';
import { knownSkills, trainingOf, ultimateOf } from '../../../content/skills.js';
import { SPECIES, speciesNamed, type Species } from '../../../content/species.js';
import { SUMMONS } from '../../../content/summons.js';
import { TRAITS } from '../../../content/traits.js';
import { WEATHER_ROUNDS, WEATHERS } from '../../../content/weather.js';
import { createBattle } from '../../../engine/battle.js';
import { averageDamage } from '../../../engine/damage.js';
import { judge } from '../../../engine/effects/index.js';
import { Foresight } from '../../../engine/foresight.js';
import { speedOf, stampOf } from '../../../engine/rules.js';
import { buildUnit, NO_BONUS, unitSetup } from '../../../engine/setup.js';
import { creatureStats } from '../../../engine/stats.js';
import type { BattleState, Unit, UnitSetup } from '../../../engine/types.js';
import { CUES, gainOf } from '../team.js';
import { senseOf, SENSES, sensesOfTrait, type Sense, type Worths } from './senses.js';

// Which effect of a move does most of each good
export type Sources = Partial<Record<Sense, SkillEffect>>;
export interface Move { name: string; every: number; worth: Worths; by: Sources; effects: SkillEffect[]; element: Element }
export interface UsedMove extends Move { rate: number }
// What is already there when it acts
export type Situation = Cue | WeatherId | 'drawn';
export type Gains = Partial<Record<Situation, number>>;
export interface Reading {
  setup: UnitSetup;
  // Shares of a usual health bar for each turn
  each: Record<Sense, number>;
  // The plain attack comes last
  moves: UsedMove[]; ultimate: Move; trait: Worths;
  hits: Partial<Record<Element, { rate: number; damage: number }>>;
  // Foes that get it each turn
  leaves: Partial<Record<Cue, number>>;
  // Usual hits it takes to fell it
  bulk: number; speed: number;
  // Extra damage of each turn, only worked out when asked
  gains: () => Gains;
}

const FIGURES = ['Brinepup', 'Thimbloom', 'Kitelet', 'Cairnlet', 'Quarrat', 'Kilnadillo'];
const MATE_HEALTH = 0.55;
const OWN_HEALTH = 0.8;
const LATELY_LOST = 0.35;
const ROUND = 4;
const USUAL_POWER = 1.2;
const STARS = 2;
const FEW = 3;
// Turns of one member between two ultimates
export const ULTIMATE_EVERY = 8;
const WORTH_A_TURN = 0.8;
const NOTICED = 0.03;
// A coat or a glare only works when somebody strikes it
const ON_BEING_HIT = 0.7;
const HELPER_ROUNDS = 0.8;

const usual = (key: keyof Species['base']) => SPECIES.reduce((sum, { base }) => sum + base[key], 0) / SPECIES.length;
const USUAL_BASE = { hp: usual('hp'), atk: usual('atk'), def: usual('def'), spd: usual('spd') };

// Straw figures of usual strength, so everybody is weighed alike
function openBench(level: number): BattleState {
  const setups = FIGURES.map((name) => {
    const species = speciesNamed(name);
    return unitSetup(species, level, creatureStats({ ...species, base: USUAL_BASE }, level, STARS, 'even'));
  });
  const { state } = createBattle({ seed: 1, teams: [setups.slice(0, FEW), setups.slice(FEW)], ai: [null, null] });
  const { hp, atk, def, spd } = setups[0]!.stats;
  state.round = ROUND;
  for (const unit of state.units) {
    Object.assign(unit, { masked: true, role: 'Combat', young: false, maxHp: hp, hp, atk, def, spd, barrier: 0, conditions: [], status: null, anchored: false, hitIn: 0, lastSkill: unit.skills[1]?.id });
    if (unit.side === 1) continue;
    unit.hp = Math.round(hp * MATE_HEALTH);
    unit.skills = unit.skills.map((skill) => ({ ...skill, cooldown: 2 }));
    unit.wounds = [[stampOf(state), Math.round(hp * LATELY_LOST)]];
  }
  return state;
}

const none = () => Object.fromEntries(SENSES.map((sense) => [sense, 0])) as Record<Sense, number>;
export const totalOf = (worth: Worths) => SENSES.reduce((sum, sense) => sum + (worth[sense] ?? 0), 0);
export const damageIn = ({ strike = 0, sweep = 0 }: Worths) => strike + sweep;
const isCue = (situation?: Situation): situation is Cue => CUES.includes(situation as Cue);

interface Seat { state: BattleState; unit: Unit; sight: Foresight; bar: number }
interface Deed { effects: SkillEffect[]; target: SkillTarget; element: Element; boost: number; skilled: boolean }
type Known = Pick<Reading, 'moves' | 'ultimate'>;

function sitDown(bench: BattleState, setup: UnitSetup, situation?: Situation): Seat {
  const [, mate, other, ...foes] = bench.units as [Unit, Unit, Unit, Unit, Unit, Unit];
  const built = buildUnit(setup, 0, 0, NO_BONUS);
  const unit = { ...built, anchored: false, hp: Math.round(built.maxHp * OWN_HEALTH) };
  const opposite = (foe: Unit): Unit => ({
    ...foe, elements: [unit.elements[0]!], status: isCue(situation) && situation !== 'marked' ? { kind: situation, turns: 2 } : null,
    // Marked without the damage that everybody gets from it
    conditions: situation === 'marked' ? [{ id: 'marked', turns: 2, amount: 0, since: 0 }] : [],
  });
  const units = [unit, { ...mate, taunting: situation === 'drawn' }, other, ...foes.map(opposite)];
  const order = [...units].sort((a, b) => speedOf(b) - speedOf(a)).map(({ id }) => id);
  const weather = situation && situation in WEATHERS ? { id: situation as WeatherId, rounds: WEATHER_ROUNDS } : null;
  const state = { ...bench, units, order, turn: order.indexOf(unit.id), weather };
  return { state, unit, sight: new Foresight(state, unit, false), bar: mate.maxHp };
}

// Where a hit lands best, as anybody would aim it
function aimOf({ state, unit }: Seat, target: SkillTarget): Unit {
  if (target === 'ally') return state.units[1]!;
  if (target !== 'enemy') return unit;
  const open = state.units.filter(({ side }) => side === 1);
  if (!TRAITS[unit.kit].rules.dealsMore) return open[1]!;
  const hit = (foe: Unit) => averageDamage(state, unit, foe, { element: unit.elements[0]!, power: 1 });
  return open.reduce((best, foe) => (hit(foe) > hit(best) ? foe : best));
}

const chipsOf = (effect: SkillEffect) => (effect.kind === 'hit' ? effect.guardDamage : effect.kind === 'chip' || effect.kind === 'ready' ? effect.guard : 0) ?? 0;
const HITS_ALL: SkillEffect['kind'][] = ['douse', 'ripen'];
function damageWorths(effect: SkillEffect, share: number, ownBar: number): Worths {
  const all = HITS_ALL.includes(effect.kind) || (effect.kind === 'hit' && effect.to === 'foes');
  if (all) return { strike: share / FEW, sweep: (share * (FEW - 1)) / FEW };
  if (effect.kind !== 'hit') return { strike: share };
  return { strike: share, sweep: share * (effect.splash ?? 0) * (FEW - 1), armour: Math.min(0.5, share * (effect.drain ?? 0) * ownBar) };
}

// What a move does, told apart by what it is good for
function weigh(seat: Seat, deed: Deed): Pick<Move, 'worth' | 'by'> {
  const { state, unit, sight, bar } = seat;
  const [worth, by, most]: [Worths, Sources, Worths] = [{}, {}, {}];
  const add = (effect: SkillEffect, more: Worths) => {
    for (const sense of SENSES) {
      const amount = more[sense];
      if (!amount) continue;
      worth[sense] = (worth[sense] ?? 0) + amount;
      if (amount > (most[sense] ?? 0)) { most[sense] = amount; by[sense] = effect; }
    }
  };
  const target = aimOf(seat, deed.target);
  // Elements only count against real foes
  const plain = effectiveness(deed.element, [unit.elements[0]!]);
  const fair = plain * (plain > 1.05 && unit.role === 'Combat' ? 1.15 : 1);
  for (const effect of deed.effects) {
    const { score, damage } = judge({ state, user: unit, sight, ...deed, target }, [effect]);
    if (effect.kind === 'summon') { add(effect, helperWorths(seat, effect)); continue; }
    if (damage) add(effect, damageWorths(effect, damage / fair / bar, bar / unit.maxHp));
    else add(effect, { [senseOf(effect)]: effect.kind === 'recoil' ? score : Math.max(0, score) });
    add(effect, { crack: chipsOf(effect), sky: effect.kind === 'weather' && effect.id ? 1 : 0, heal: effect.kind === 'revive' ? effect.share / 2 : 0 });
  }
  return { worth, by };
}
function helperWorths(seat: Seat, { id, rounds }: Extract<SkillEffect, { kind: 'summon' }>): Worths {
  const { effects, element } = SUMMONS[id];
  const { strike = 0, sweep = 0, lasting = 0, ...rest } = weigh(seat, { effects, element, target: 'enemy', boost: 1, skilled: false }).worth;
  return Object.fromEntries(Object.entries({ ...rest, lasting: lasting + strike + sweep }).map(([sense, amount]) => [sense, amount * rounds * HELPER_ROUNDS]));
}

function knownOf(seat: Seat): { moves: Move[]; ultimate: Move } {
  const { unit } = seat;
  const own = unit.elements[0]!;
  const move = ({ name, effects, target, element, cooldown }: Pick<Move, 'name' | 'effects'> & { target: SkillTarget; element: Element | null; cooldown: number }, boost: number, skilled = true): Move =>
    ({ name, effects, element: element ?? own, every: cooldown + 1, ...weigh(seat, { effects, target, element: element ?? own, boost, skilled }) });
  const rankOf = (id: string) => unit.skills.find((skill) => skill.id === id)?.rank ?? 1;
  return {
    moves: [
      ...knownSkills(unit).map((skill) => move(skill, boostAt(rankOf(skill.id)))),
      move({ name: 'Attack', effects: [{ kind: 'hit', power: 1 }], target: 'enemy', element: null, cooldown: 0 }, 1, false),
    ],
    ultimate: move(ultimateOf(unit), trainingOf(unit.skills)),
  };
}
// How often each move is used, the best first, and the attack in between
function ratesOf(moves: Move[]): number[] {
  const [skills, attack] = [moves.slice(0, -1), moves.at(-1)!];
  let left = 1;
  const rates = new Map<Move, number>();
  for (const move of [...skills].sort((a, b) => totalOf(b.worth) - totalOf(a.worth))) {
    const rate = totalOf(move.worth) > totalOf(attack.worth) * WORTH_A_TURN ? Math.min(left, 1 / move.every) : 0;
    left -= rate;
    rates.set(move, rate);
  }
  return moves.map((move) => rates.get(move) ?? left);
}

const damageOf = ({ moves, ultimate }: { moves: Move[]; ultimate: Move }, rates: number[]) =>
  moves.reduce((sum, { worth }, i) => sum + damageIn(worth) * rates[i]!, 0) + damageIn(ultimate.worth) / ULTIMATE_EVERY;

function situationsFor(setup: UnitSetup): Situation[] {
  const { dealsMore } = TRAITS[setup.kit].rules;
  const waits = (effect: SkillEffect) => effect.kind === 'hit' && (effect.bonus?.when === 'drawn' || Boolean(effect.ignoresIfDrawn));
  const lovesWeather = (id: WeatherId) => dealsMore?.when === 'weather' || WEATHERS[id].elements.some((element) => setup.elements.includes(element));
  return [
    ...CUES.filter((cue) => gainOf(cue, setup) !== null),
    ...(Object.keys(WEATHERS) as WeatherId[]).filter(lovesWeather),
    ...(dealsMore?.when === 'drawn' || [...knownSkills(setup), ultimateOf(setup)].some(({ effects }) => unfolded(effects).some(waits)) ? ['drawn' as const] : []),
  ];
}
// The same moves as ever, only somewhere better
function gainsOf(bench: BattleState, setup: UnitSetup, known: Known): Gains {
  const rates = known.moves.map(({ rate }) => rate);
  const before = damageOf(known, rates);
  const more = situationsFor(setup).map((situation) => [situation, damageOf(knownOf(sitDown(bench, setup, situation)), rates) - before] as const);
  return Object.fromEntries(more.filter(([, gain]) => gain > before * NOTICED));
}

const HOW_MANY: Partial<Record<Receiver, number>> = { foes: FEW, others: FEW - 1, team: FEW };
const leftBy = (cue: Cue, { effects, rate }: UsedMove) => rate * unfolded(effects).filter(leaves(cue))
  .reduce((count, effect) => count + ('chance' in effect ? effect.chance : ON_BEING_HIT) * ('to' in effect && effect.to ? HOW_MANY[effect.to] ?? 1 : 1), 0);

function bulkOf({ state, unit }: Seat): number {
  const foe = state.units[FEW]!;
  const element = foe.elements[0]!;
  return (unit.maxHp * effectiveness(element, unit.elements)) / averageDamage(state, foe, unit, { element, power: USUAL_POWER });
}

export type Reader = (setup: UnitSetup) => Reading;
const readers = new Map<number, Reader>();
export function openReader(level: number): Reader {
  const reader = readers.get(level) ?? readerAt(level);
  readers.set(level, reader);
  return reader;
}

// For all players together
const REMEMBERED = 3000;
const known = new Map<string, Reading>();
const keyOf = (bench: number, { speciesId, level, stats, skillRanks }: UnitSetup) => `${bench}.${speciesId}.${level}.${Object.values(stats).join('.')}.${Object.values(skillRanks).join('')}`;
// The same creature reads the same, however often somebody asks
function remembering(level: number, read: Reader): Reader {
  return (setup) => {
    const key = keyOf(level, setup);
    const before = known.get(key);
    if (before) return { ...before, setup };
    if (known.size >= REMEMBERED) known.clear();
    const reading = read(setup);
    known.set(key, reading);
    return reading;
  };
}
// Reads a creature by the rules of battle, so new abilities need no line here
function readerAt(level: number): Reader {
  const bench = openBench(level);
  return remembering(level, (setup) => {
    const seat = sitDown(bench, setup);
    const { moves, ultimate } = knownOf(seat);
    const rates = ratesOf(moves);
    const used: Known = { moves: moves.map((move, i) => ({ ...move, rate: rates[i]! })), ultimate };
    const { rules } = TRAITS[setup.kit];
    const trait = sensesOfTrait(rules);
    const each = none();
    for (const sense of SENSES) each[sense] = (trait[sense] ?? 0) + used.moves.reduce((sum, { worth, rate }) => sum + (worth[sense] ?? 0) * rate, 0);
    const hits: Reading['hits'] = {};
    for (const { worth, element, rate } of used.moves) {
      const damage = damageIn(worth) * rate;
      if (damage) hits[element] = { rate: (hits[element]?.rate ?? 0) + rate, damage: (hits[element]?.damage ?? 0) + damage };
    }
    const left = CUES.map((cue) => [cue, used.moves.reduce((sum, move) => sum + leftBy(cue, move), rules.brands?.status === cue ? rules.brands.chance : 0)] as const);
    let gains: Gains | undefined;
    return {
      setup, each, ...used, trait, hits, leaves: Object.fromEntries(left.filter(([, count]) => count > 0)),
      bulk: bulkOf(seat), speed: setup.stats.spd / seat.state.units[1]!.spd, gains: () => (gains ??= gainsOf(bench, setup, used)),
    };
  });
}
