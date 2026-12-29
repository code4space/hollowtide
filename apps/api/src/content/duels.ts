import type { DuelLobbyView } from '@hollowtide/contracts';
import { unitSetup } from '../engine/setup.js';
import { creatureStats, powerRating } from '../engine/stats.js';
import type { UnitSetup } from '../engine/types.js';
import { SPECIES, type Species } from './species.js';

export const DUEL_LEVEL = 50;
export const DUEL_TEAM = 3;
export const DUEL_ROUNDS = 15;
// Shorter duels pay nothing
export const PAID_FROM_ROUND = 3;
export const PAID_DUELS_PER_DAY = 5;
export const DUEL_PRIZES: DuelLobbyView['prizes'] = {
  win: { draw: 1, shell: 2, dust: 25 },
  loss: { reed: 1, dust: 8 },
};
// Turns missed in a row before losing
export const MISSES_ALLOWED = 3;
export const INVITE_MINUTES = 10;
export const FRIEND_LIMIT = 100;
export const START_RATING = 1000;

// Letters and digits that look alike are left out
export const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;
export const CODE_PATTERN = new RegExp(`^[${CODE_LETTERS}]{${CODE_LENGTH}}$`);

const SECOND = 1000;
export interface DuelClock { turn: number; afterCommand: number; comeBack: number; lateness: number }
export const DUEL_CLOCK: DuelClock = { turn: 45 * SECOND, afterCommand: 20 * SECOND, comeBack: 60 * SECOND, lateness: 0.5 * SECOND };

const plainStats = (species: Species) => creatureStats(species, DUEL_LEVEL, 1, 'even');
const DUEL_POWER = SPECIES.reduce((sum, species) => sum + powerRating(plainStats(species)), 0) / SPECIES.length;

// Early forms have simpler signatures
const EARLY_FORM_HELP = 1.04;
// Outliers, measured with npm run sim -- forms
export const FORM_HELP: Record<string, number> = {
  Tonicat: 0.93, Gustray: 0.96, Kitelet: 0.97, Filabee: 0.97, Cairnlet: 1, Quarrat: 1, Lurelet: 1, Snuffox: 0.99, Monocalf: 0.99, Stingalong: 1.02, Chimlet: 1,
  Rotinoo: 1.03, Crumbino: 1.06, Jouley: 1.07, Aspicle: 1.09,
  Kilnadillo: 0.98, Floemperor: 1.02, Hollowulf: 1.05,
  Cumulamb: 1.09, Mopewing: 1.06, Nudibrat: 1.07, Brinepup: 1.05, Brinehelm: 1.05, Erminkle: 1.08, Erminence: 1.08, Slagbuck: 1.09,
  Cinderkid: 1.11, Floeling: 1.12, Lampinch: 1.13,
  Lampincer: 1.15, Thimbloom: 1.19, Brambloom: 1.15, Yaklet: 1.25,
};
export const helpFor = ({ name, evolvesTo }: Species) => FORM_HELP[name] ?? (evolvesTo.length ? EARLY_FORM_HELP : 1);

// The same total power for all, apart from the help
export function duelSetup(species: Species): UnitSetup {
  const plain = plainStats(species);
  const share = (DUEL_POWER / powerRating(plain)) * helpFor(species);
  const even = (value: number) => Math.round(value * share);
  return unitSetup(species, DUEL_LEVEL, { hp: even(plain.hp), atk: even(plain.atk), def: even(plain.def), spd: even(plain.spd) }, 1, { even: true });
}
