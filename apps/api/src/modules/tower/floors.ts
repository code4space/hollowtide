import { createHash } from 'node:crypto';
import type { BossRuleId } from '../../content/bosses.js';
import { BOSS_RULES } from '../../content/bosses.js';
import { statusOf, type Wanted } from '../../content/crews.js';
import { ELEMENTS } from '../../content/elements.js';
import { RIVAL_SPECIES, speciesNamed, type Species } from '../../content/species.js';
import {
  BOSS_EVERY, ECHO_GUARD, ECHOES, ELITE_EVERY, forceOf, FOES_PER_FLOOR, levelOf, MIGHT, skillRankOf, THEMES, tiersOf, toughnessOf, type FloorKind, type Theme,
} from '../../content/tower.js';
import type { QuirkId, Role, Stats } from '@hollowtide/contracts';
import { buildFight } from '../../engine/enemies.js';
import { drawQuirks, mostQuirks } from '../../engine/quirks/assign.js';
import { pick, roll, type RngHolder } from '../../engine/rng.js';
import type { Grade, UnitSetup } from '../../engine/types.js';

export interface FloorPlan { floor: number; kind: FloorKind; level: number; theme: Theme | null; species: Species[]; rule: BossRuleId | null; quirks: QuirkId[] }

const RULES = Object.keys(BOSS_RULES) as BossRuleId[];
const ROLES: Role[] = ['Tanker', 'Combat', 'Support'];
export const GRADES: Record<FloorKind, Grade> = { normal: 'trainer', elite: 'elite', boss: 'boss' };

export const seeded = (...parts: (string | number)[]): RngHolder => ({ rng: createHash('sha256').update(parts.join('|')).digest().readInt32LE() });
export const kindOf = (floor: number): FloorKind => (floor % BOSS_EVERY === 0 ? 'boss' : floor % ELITE_EVERY === 0 ? 'elite' : 'normal');

const shuffled = <T>(rng: RngHolder, list: readonly T[]): T[] =>
  list.map((item) => ({ item, at: roll(rng) })).sort((a, b) => a.at - b.at).map(({ item }) => item);

// Whole list once per cycle, never twice in a row
function rotation<T>(season: string, name: string, list: readonly T[], nth: number): T {
  const cycle = Math.floor(nth / list.length);
  const orderOf = (index: number) => shuffled(seeded(season, name, index), list);
  const order = orderOf(cycle);
  if (cycle && order[0] === orderOf(cycle - 1).at(-1)) [order[0], order[1]] = [order[1]!, order[0]!];
  return order[nth % list.length]!;
}

function draft(rng: RngHolder, floor: number, wanted: Wanted, chosen: Species[]): Species {
  const [low, high] = tiersOf(floor);
  const fits = RIVAL_SPECIES.filter((species) => wanted(species) && !chosen.includes(species));
  for (let slack = 0; slack < 8; slack++) {
    const pool = fits.filter(({ tier }) => tier >= low - slack && tier <= high + slack);
    if (pool.length) return pick(rng, pool);
  }
  throw new Error(`No creature fits floor ${floor}`);
}

function wantedBy({ slots }: Theme, element: string, chosen: Species[]): Wanted {
  if (slots === 'oneElement') return ({ elements }) => elements.some((own) => own === element);
  if (slots === 'manyStatuses') return (species) => statusOf(species) !== undefined && chosen.every((other) => statusOf(other) !== statusOf(species));
  return slots[chosen.length]!;
}
function themed(rng: RngHolder, floor: number, theme: Theme): Species[] {
  const element = pick(rng, ELEMENTS);
  const chosen: Species[] = [];
  while (chosen.length < FOES_PER_FLOOR) chosen.push(draft(rng, floor, wantedBy(theme, element, chosen), chosen));
  return chosen;
}
// Helpers complete the crew
function court(rng: RngHolder, floor: number, rule: BossRuleId): Species[] {
  const beast = speciesNamed(ECHOES[rule].beast);
  const chosen = [beast];
  for (const role of ROLES.filter((other) => other !== beast.role)) {
    chosen.push(draft(rng, floor, (species) => species.role === role && species.elements.some((element) => beast.elements.includes(element)), chosen));
  }
  return chosen;
}

const QUIRKS_FROM_FLOOR = 4;
// Drawn apart, so the foes of a floor stay who they were
function habits(season: string, floor: number, kind: FloorKind, species: Species[]): QuirkId[] {
  if (floor < QUIRKS_FROM_FLOOR) return [];
  const rng = seeded(season, 'habits', floor);
  const level = levelOf(floor);
  return drawQuirks(rng, level, species.map(({ role }) => role), kind === 'elite' ? mostQuirks(level) : 1);
}

export function floorPlan(season: string, floor: number): FloorPlan {
  const kind = kindOf(floor);
  const rng = seeded(season, 'floor', floor);
  const bossesBelow = Math.floor((floor - 1) / BOSS_EVERY);
  const shared = { floor, kind, level: levelOf(floor) };
  if (kind === 'boss') {
    const rule = rotation(season, 'rules', RULES, bossesBelow);
    return { ...shared, theme: null, species: court(rng, floor, rule), rule, quirks: [] };
  }
  const theme = rotation(season, 'themes', THEMES, floor - 1 - bossesBelow);
  const species = themed(rng, floor, theme);
  return { ...shared, theme, species, rule: null, quirks: habits(season, floor, kind, species) };
}

const scaled = (stats: Stats, by: Stats): Stats => ({
  hp: Math.round(stats.hp * by.hp), atk: Math.round(stats.atk * by.atk), def: Math.round(stats.def * by.def), spd: Math.round(stats.spd * by.spd),
});
export function floorFoes(season: string, { floor, kind, level, species, rule, quirks }: FloorPlan): UnitSetup[] {
  const { hp, atk, def, guard } = MIGHT[kind];
  const [toughness, force] = [toughnessOf(floor), forceOf(floor)];
  const setups = buildFight(seeded(season, 'foes', floor), {
    grade: GRADES[kind], level, strength: 1, guard, skillRank: skillRankOf(floor), foes: species.map(({ name }) => ({ species: name })),
    boss: rule ? { rule, bulk: ECHOES[rule].bulk, guard: ECHO_GUARD } : undefined, quirks,
  }, FOES_PER_FLOOR);
  return setups.map((setup, i) => ({
    ...setup, name: rule && i === 0 ? `${setup.name} Echo` : setup.name,
    stats: scaled(setup.stats, { hp: hp * toughness, atk: atk * force, def: def * force, spd: 1 }),
  }));
}
