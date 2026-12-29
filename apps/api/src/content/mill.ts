import type { Element, ProgramId } from '@hollowtide/contracts';
import type { Amounts } from '../economy/ledger.js';
import { enemyExp, TEAM_SIZE } from './economy.js';
import { ELEMENTS } from './elements.js';

export interface Program { id: ProgramId; name: string; text: string; hours: number[]; from: number; fights: number }
// Fights is what a whole long shift is worth, in arena fights at its level
export const LONG_SHIFT = 8;
export const PROGRAMS: Program[] = [
  { id: 'wheel', name: 'The Wheel', text: 'Round and round, and a little wiser each time. It learns for as long as it stays.', hours: [1, 4, 8], from: 1, fights: 6 },
  { id: 'errands', name: 'Harbour Errands', text: 'Parcels, buckets, one very old goose. It comes home with treats and dust, and sometimes with a page to read.', hours: [4], from: 2, fights: 0 },
  { id: 'songs', name: 'The Old Songs', text: 'Moth hums, and the mill hums back. It brings home one echo of its family, and learns a little on the side.', hours: [LONG_SHIFT], from: 3, fights: 1.5 },
];
export const programNamed = (id: ProgramId): Program => PROGRAMS.find((program) => program.id === id)!;

export interface MillLevel { places: number; cost: Amounts; brings: string[]; pace?: number; wheel?: number }
export const MILL_LEVELS: MillLevel[] = [
  { places: 1, cost: {}, brings: ['The Wheel'] },
  { places: 2, cost: { dust: 200 }, brings: ['Room for one more', 'Harbour Errands'] },
  { places: 2, cost: { dust: 450, wick: 1 }, brings: ['The Old Songs'] },
  { places: 3, cost: { dust: 900, glass: 1 }, brings: ['Room for one more', 'The Wheel teaches a fifth more'], wheel: 1.2 },
  { places: 4, cost: { dust: 1600, amber: 2 }, brings: ['Room for one more', 'Everything takes a fifth less time'], wheel: 1.2, pace: 0.8 },
];
export const millAt = (level: number): MillLevel => MILL_LEVELS[Math.min(level, MILL_LEVELS.length) - 1]!;

// Two who share an element, for as long as both are there
export const KINDRED = 0.1;
// So that a full team can always go out
export const STAY_HOME = TEAM_SIZE;

const arenaFight = (level: number) => TEAM_SIZE * enemyExp(level);
export function shiftExp(program: ProgramId, hours: number, level: number, millLevel: number): number {
  const better = program === 'wheel' ? millAt(millLevel).wheel ?? 1 : 1;
  return Math.round((programNamed(program).fights * better * arenaFight(level) * hours) / LONG_SHIFT);
}
export const lastsFor = (hours: number, millLevel: number) => Math.round(hours * (millAt(millLevel).pace ?? 1) * 3_600_000);

// Another one each day
export const wantedOn = (dayIndex: number): Element => ELEMENTS[(dayIndex * 7) % ELEMENTS.length]!;
export const ERRANDS = { treats: 4, dust: 24, page: 0.35, wanted: 1.5 };
