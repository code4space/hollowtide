import type { ShiftForecast } from '@hollowtide/contracts';
import { learningOf, type FamilyMarks } from '../../content/mastery.js';
import { ERRANDS, KINDRED, lastsFor, shiftExp, wantedOn } from '../../content/mill.js';
import { getSpecies } from '../../content/species.js';
import { TREAT_IDS } from '../../content/treats.js';
import type { CreatureRow, ShiftRow } from '../../db/schema.js';
import { combined, type Amounts } from '../../economy/ledger.js';
import type { Random } from '../gacha/odds.js';
import { dayOf } from '../journal/calendar.js';
import { learnUpTo } from '../roster/learning.js';

export type Shift = Pick<ShiftRow, 'creatureId' | 'program' | 'hours' | 'startedAt' | 'endsAt'>;
// Somebody else who was at the mill, and what it is
export type Colleague = Shift & { speciesId: number };
type Worker = Pick<CreatureRow, 'id' | 'speciesId' | 'level' | 'exp' | 'star'>;
export interface Conditions { ceiling: number; millLevel: number; marks: FamilyMarks; colleagues: Colleague[] }

export const planned = (creatureId: string, program: Shift['program'], hours: number, millLevel: number, now = new Date()): Shift =>
  ({ creatureId, program, hours, startedAt: now, endsAt: new Date(now.getTime() + lastsFor(hours, millLevel)) });
export const isReady = ({ endsAt }: Pick<Shift, 'endsAt'>, now: Date) => endsAt <= now;
// How much of it is behind the worker
export function workedShare({ startedAt, endsAt }: Shift, now: Date): number {
  const whole = endsAt.getTime() - startedAt.getTime();
  return whole <= 0 ? 1 : Math.min(1, Math.max(0, (now.getTime() - startedAt.getTime()) / whole));
}
const isKin = (a: number, b: number) => getSpecies(a).elements.some((element) => getSpecies(b).elements.includes(element));
const overlap = (a: Shift, b: Shift, until: number) => Math.max(0, Math.min(a.endsAt.getTime(), b.endsAt.getTime(), until) - Math.max(a.startedAt.getTime(), b.startedAt.getTime()));
// Part of the time spent beside somebody of its own element
export function kindredShare(shift: Shift, speciesId: number, colleagues: Colleague[], now = shift.endsAt): number {
  if (shift.program !== 'wheel') return 0;
  const until = Math.min(shift.endsAt.getTime(), now.getTime());
  const spent = until - shift.startedAt.getTime();
  const beside = colleagues.filter((other) => other.program === 'wheel' && other.creatureId !== shift.creatureId && isKin(speciesId, other.speciesId));
  return spent <= 0 ? 0 : Math.max(0, ...beside.map((other) => overlap(shift, other, until))) / spent;
}

export function lessonAt(shift: Shift, worker: Worker, { ceiling, millLevel, marks, colleagues }: Conditions, now: Date) {
  const whole = shiftExp(shift.program, shift.hours, worker.level, millLevel);
  const kindred = 1 + KINDRED * kindredShare(shift, worker.speciesId, colleagues, now);
  return learnUpTo(worker, ceiling, whole * workedShare(shift, now) * kindred * learningOf(marks));
}

export const wantedFor = ({ startedAt }: Pick<Shift, 'startedAt'>) => wantedOn(dayOf(startedAt).index);
const isWanted = (shift: Shift, { speciesId }: Pick<Worker, 'speciesId'>) => getSpecies(speciesId).elements.includes(wantedFor(shift));
const alsoOf = (shift: Shift, worker: Worker): string | null => {
  if (shift.program === 'songs') return '1 echo of its family';
  if (shift.program === 'wheel') return null;
  return isWanted(shift, worker) ? 'Treats and dust, half as much again today, and often a page to read' : 'Treats and dust, and sometimes a page to read';
};
export function forecastOf(shift: Shift, worker: Worker, conditions: Conditions): ShiftForecast {
  const { level, gained, capped } = lessonAt(shift, worker, conditions, shift.endsAt);
  return { hours: shift.hours, exp: gained, levelTo: level, capped, also: alsoOf(shift, worker) };
}

export function errandLoot(shift: Shift, worker: Worker, random: Random): Amounts {
  const more = isWanted(shift, worker) ? ERRANDS.wanted : 1;
  const treats = Array.from({ length: ERRANDS.treats * more }, () => ({ [TREAT_IDS[Math.floor(random() * TREAT_IDS.length)]!]: 1 }) as Amounts);
  return treats.reduce(combined, { dust: Math.round(ERRANDS.dust * more), ...(random() < ERRANDS.page * more && { notes: 1 }) });
}
