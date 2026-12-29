import type { ArenaMode, Tier } from '@hollowtide/contracts';
import type { Fight, FoeSlot } from '../content/islands.js';
import { IDEAS } from '../content/crews.js';
import { RIVAL_SPECIES, speciesNamed, WILD_SPECIES, type Species } from '../content/species.js';
import { TEMPERAMENT_IDS } from '../content/temperaments.js';
import type { TrialDef } from '../content/trials.js';
import { getSleeper, getTwist } from '../content/sleepers.js';
import { drawQuirks, mostQuirks, withQuirks } from './quirks/assign.js';
import { pick, roll, type RngHolder } from './rng.js';
import { unitSetup } from './setup.js';
import { LEAD } from './sleepers/common.js';
import type { SleeperPlan } from './sleepers/index.js';
import { creatureStats, starPower } from './stats.js';
import type { Grade, UnitSetup } from './types.js';
import { guestsFor, isNew, withinReach } from './welcome.js';

interface Difficulty { grade: Grade; strongestCounts: number; levels: [number, number]; tierShift: number; strength: number; guard: number; skillRank: number; ideas: number; bulk: number; quirks: number }
export const DIFFICULTY: Record<ArenaMode, Difficulty> = {
  normal: { grade: 'trainer', strongestCounts: 0.5, levels: [-1, 1], tierShift: 0, strength: 0.9, guard: 3, skillRank: 1, ideas: 0.35, bulk: 1.04, quirks: 0.65 },
  highStakes: { grade: 'elite', strongestCounts: 1, levels: [0, 2], tierShift: 0.5, strength: 0.87, guard: 4, skillRank: 2, ideas: 0.7, bulk: 1.15, quirks: 1 },
};
// From here on the hidden forms show up
const SECRETS_FROM_TIER = 5;
const ARENA_QUIRKS_FROM = 6;

export interface Rival { level: number; tier: Tier; star?: number; skillRanks?: Record<string, number> }
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const BULK_PER_RANK = 0.08;
export function buildEnemies(rng: RngHolder, mode: ArenaMode, team: Rival[]): UnitSetup[] {
  const { strongestCounts, levels, tierShift, guard, ideas, quirks, ...base } = DIFFICULTY[mode];
  const average = (key: 'level' | 'tier') => mean(team.map((unit) => unit[key]));
  const strongest = Math.max(...team.map((unit) => unit.level));
  // Newcomers must not make fights trivial
  const teamLevel = Math.round(strongest * strongestCounts + average('level') * (1 - strongestCounts));
  const teamTier = average('tier') + tierShift;
  // Enemies train as you do
  const trained = mean(team.flatMap(({ skillRanks = {} }) => Object.values(skillRanks))) || 1;
  const strength = base.strength * starPower(mean(team.map(({ star = 1 }) => star)));
  const skillRank = Math.max(base.skillRank, Math.floor(trained));
  // Stronger skills would shorten every fight
  const bulk = base.bulk * (1 + BULK_PER_RANK * (trained - 1));
  const known = average('tier') >= SECRETS_FROM_TIER ? RIVAL_SPECIES : WILD_SPECIES;
  const near = known.filter((species) => Math.abs(species.tier - teamTier) <= 1);
  const foes = trio(rng, near.length >= team.length ? near : known, team.length, ideas).map((species) => {
    const level = Math.max(1, teamLevel + levels[0] + Math.floor(roll(rng) * (levels[1] - levels[0] + 1)));
    return foe(rng, species, { level, strength, guard, skillRank, bulk });
  });
  if (teamLevel < ARENA_QUIRKS_FROM || roll(rng) >= quirks) return foes;
  const count = roll(rng) < quirks / 2 ? mostQuirks(teamLevel) : 1;
  return withQuirks(rng, foes, drawQuirks(rng, teamLevel, foes.map(({ role }) => role), count));
}

// Some trios are built around an idea
function trio(rng: RngHolder, pool: Species[], size: number, ideas: number): Species[] {
  const chosen: Species[] = [];
  const idea = roll(rng) < ideas ? pick(rng, IDEAS) : [];
  while (chosen.length < size) {
    const free = pool.filter((species) => !chosen.includes(species));
    const fits = free.filter(idea[chosen.length] ?? (() => true));
    chosen.push(pick(rng, fits.length ? fits : free));
  }
  return chosen;
}

interface Power { level: number; strength: number; guard: number; skillRank: number; bulk?: number }
function foe(rng: RngHolder, species: Species, { level, strength, guard, skillRank, bulk = 1 }: Power): UnitSetup {
  const stats = creatureStats(species, level, 1, pick(rng, TEMPERAMENT_IDS));
  const scale = (value: number) => Math.round(value * strength);
  return unitSetup(species, level, { hp: scale(stats.hp * bulk), atk: scale(stats.atk), def: scale(stats.def), spd: stats.spd }, skillRank, { maxGuard: guard });
}

// The great one first, then whatever fights beside it
export function buildSleeper({ id, depth, twist }: SleeperPlan): UnitSetup[] {
  const { species, parts, depths } = getSleeper(id);
  const { level, strength, bulk, guard } = depths[depth];
  const { strength: harder = 1, bulk: thicker = 1 } = getTwist(twist ?? null) ?? {};
  const [body, power] = [strength * bulk * thicker, strength * harder];
  const member = (name: string, part: string, share: number, maxGuard: number) => {
    const kind = speciesNamed(name);
    const own = creatureStats(kind, level, 1, 'even');
    const base = creatureStats(speciesNamed(species), level, 1, 'even');
    return unitSetup(kind, level, { hp: Math.round(base.hp * body * share), atk: Math.round(own.atk * power), def: Math.round(own.def * strength), spd: own.spd }, 1, { maxGuard, part });
  };
  return [member(species, LEAD, 1, guard), ...parts.map((part) => member(part.species, part.key, part.bulk, part.guard))];
}

const REFLECTION = { guard: 4, skillRank: 2, beside: { share: 0.62, guard: 3 } };
// What it could become, and two who came along
export function buildReflection({ into, beside, level, might, bulk }: TrialDef): UnitSetup[] {
  const member = (species: Species, share: number, maxGuard: number) => {
    const own = creatureStats(species, level, 1, 'even');
    return unitSetup(species, level, { hp: Math.round(own.hp * bulk * share), atk: Math.round(own.atk * might * share), def: own.def, spd: own.spd }, REFLECTION.skillRank, { maxGuard });
  };
  const { share, guard } = REFLECTION.beside;
  return [member(into, 1, REFLECTION.guard), ...beside.map((species) => member(species, share, guard))];
}

export const poolFor = ({ elements, tiers: [low, high] }: Extract<FoeSlot, { elements: unknown }>) =>
  WILD_SPECIES.filter((species) => species.tier >= low && species.tier <= high && species.elements.some((element) => elements.includes(element)));

// Newcomers arrive before their team does
const SMALL_TEAM_EASE: Record<number, { strength: number; bulk: number }> = { 1: { strength: 0.85, bulk: 0.6 }, 2: { strength: 0.9, bulk: 0.8 } };

// Wild creatures never outnumber the team
export function buildFight(rng: RngHolder, { foes, boss, quirks, welcoming, ...power }: Fight, team: UnitSetup[] = []): UnitSetup[] {
  const teamSize = team.length;
  const wild = power.grade === 'wild';
  const isFirst = Boolean(welcoming) && isNew(team, power.level);
  const slots = wild ? foes.slice(0, teamSize) : foes;
  const ease = (wild && SMALL_TEAM_EASE[teamSize]) || { strength: 1, bulk: 1 };
  const strength = power.strength * ease.strength;
  const chosen: Species[] = [];
  const free = (pool: Species[]) => pool.filter((species) => !chosen.includes(species));
  for (const [i, slot] of slots.entries()) {
    if ('species' in slot) { chosen.push(speciesNamed(slot.species)); continue; }
    const guests = isFirst ? free(guestsFor(team[i]!)) : [];
    chosen.push(pick(rng, guests.length ? guests : free(poolFor(slot))));
  }
  const setups = chosen.map((species, i) => foe(rng, species, { ...power, strength, bulk: ease.bulk, ...(boss && i === 0 ? { bulk: boss.bulk, guard: boss.guard } : {}) }));
  return withQuirks(rng, isFirst ? withinReach(team, setups) : setups, quirks);
}
