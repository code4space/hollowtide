import { getSpecies, type Species } from '../content/species.js';
import { SET_UP, setUpOf, type SetUp } from '../content/set-up.js';
import { knownSkills, skillsFor } from '../content/skills.js';
import type { Stats } from '@hollowtide/contracts';
import { rulesOf } from './traits.js';
import type { Side, Unit, UnitSetup } from './types.js';

const GUARD = 3;
type Extras = Partial<Pick<UnitSetup, 'creatureId' | 'name' | 'maxGuard' | 'health' | 'even' | 'part' | 'quirk' | 'perks'>>;
type Ranks = number | [knack: number, element: number, signature: number];
// The one place that turns a species into a fighter
export function unitSetup(species: Species, level: number, stats: Stats, ranks: Ranks = 1, extras: Extras = {}): UnitSetup {
  const { id, name, role, elements, tier, kit, grown } = species;
  return {
    creatureId: null, speciesId: id, name, level, role, elements, tier, kit, grown, stats,
    skillRanks: Object.fromEntries(skillsFor(species).map((skill, i) => [skill.id, typeof ranks === 'number' ? ranks : ranks[i]!])), ...extras,
  };
}
export const canGrow = (speciesId: number) => getSpecies(speciesId).evolvesTo.length > 0;
const isYoung = ({ speciesId, even }: Pick<UnitSetup, 'speciesId' | 'even'>) => !even && canGrow(speciesId);

export const setUpLabel = ({ cues, chance, attack }: SetUp) =>
  `${SET_UP.name}: ${attack > 1 ? `attack +${percent(attack - 1)}, and ` : ''}each hit of the team has a ${percent(chance)} chance to leave ${cues.map((cue) => (cue === 'marked' ? 'a Mark' : cue)).join(' or ')} for ${SET_UP.turns} turns`;
export interface Bonus { all: number; atk: number; labels: string[]; setUp: SetUp | null }
export const NO_BONUS: Bonus = { all: 1, atk: 1, labels: [], setUp: null };
const TEAM = 3;
const percent = (share: number) => `${Math.round(share * 100)}%`;
export function teamBonuses(team: UnitSetup[]): Bonus {
  const fullCrew = new Set(team.map((unit) => unit.role)).size === TEAM;
  const kindred = team.some((unit, i) => team.some((other, j) => j > i && unit.elements.some((e) => other.elements.includes(e))));
  const smallFry = team.length === TEAM && team.every(isYoung);
  const setUp = setUpOf(team);
  return {
    all: (fullCrew ? 1.08 : 1) * (smallFry ? 1.14 : 1), atk: (kindred ? 1.08 : 1) * (setUp?.attack ?? 1), setUp,
    labels: [
      ...(fullCrew ? ['Full Crew: all stats +8%'] : []), ...(kindred ? ['Kindred: attack +8%'] : []),
      ...(smallFry ? ['Small Fry: all stats +14%'] : []), ...(setUp ? [setUpLabel(setUp)] : []),
    ],
  };
}

export const FRESH = {
  barrier: 0, barrierRound: 0, broken: false, status: null, sleepWard: 0, fainted: false,
  next: null, taunting: false, anchored: false, extraTurn: false, hidden: false,
  covering: null, luredTo: null, place: null, delayedIn: -9, hitIn: 0, actedAt: 0, streak: null, hurtBy: null, traitShown: false, intent: null,
} satisfies Partial<Unit>;

export function buildUnit(setup: UnitSetup, side: Side, slot: number, bonus: Bonus): Unit {
  const { stats, skillRanks, maxGuard = GUARD, health = 1, even: _, quirk, ...identity } = setup;
  const maxHp = Math.round(stats.hp * bonus.all);
  const guard = maxGuard + (rulesOf(identity as Unit).steadfast ? 1 : 0);
  return {
    // Nobody falls before a first turn
    ...identity, ...FRESH, anchored: true, id: `${side === 0 ? 'a' : 'b'}${slot}`, side, young: isYoung(setup), maxHp, hp: Math.max(1, Math.round(maxHp * health)),
    atk: Math.round(stats.atk * bonus.all * bonus.atk), def: Math.round(stats.def * bonus.all), spd: Math.round(stats.spd * bonus.all),
    guard, maxGuard: guard, conditions: [], wounds: [], spent: [],
    ...(quirk && { quirk: { id: quirk, count: 0, round: 0 } }),
    skills: knownSkills(setup).map(({ id }) => ({ id, rank: skillRanks[id] ?? 1, cooldown: 0 })),
  };
}
