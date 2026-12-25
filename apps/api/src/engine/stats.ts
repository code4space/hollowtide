import type { Stats, TemperamentId } from '@hollowtide/contracts';
import type { Species } from '../content/species.js';
import { TEMPERAMENTS } from '../content/temperaments.js';

export const MAX_STAR = 5;
export const LEVELS_PER_STAR = 30;
const GROWTH = 0.03;
const STAR_BONUS = 0.04;
export const starPower = (star: number) => 1 + (star - 1) * STAR_BONUS;
const TEMPERAMENT_SHIFT = 0.1;

// Compresses extremes so low tiers stay usable
const soften = (base: number) => 40 + base * 0.55;

export const levelCap = (star: number) => star * LEVELS_PER_STAR;
export const expToNext = (level: number) => Math.round(30 + 10 * level + 0.6 * level * level);

export function creatureStats(species: Species, level: number, star: number, temperament: TemperamentId): Stats {
  const { up, down } = TEMPERAMENTS[temperament];
  const grow = (key: keyof Stats, start: number) => {
    const shift = key === up ? 1 + TEMPERAMENT_SHIFT : key === down ? 1 - TEMPERAMENT_SHIFT : 1;
    return Math.round(start * (1 + GROWTH * (level - 1)) * shift * starPower(star)) + (level - 1);
  };
  return {
    hp: grow('hp', soften(species.base.hp) * 2 + 60),
    atk: grow('atk', soften(species.base.atk)),
    def: grow('def', soften(species.base.def)),
    spd: grow('spd', soften(species.base.spd)),
  };
}
export const powerRating = ({ hp, atk, def, spd }: Stats) => Math.round(hp / 3 + atk + def + spd * 0.7);

export function gainExp(level: number, exp: number, star: number, gained: number) {
  const cap = levelCap(star);
  let current = level;
  let pool = exp + gained;
  while (current < cap && pool >= expToNext(current)) pool -= expToNext(current++);
  return { level: current, exp: current >= cap ? 0 : pool };
}
