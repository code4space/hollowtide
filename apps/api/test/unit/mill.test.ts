import { describe, expect, it } from 'vitest';
import { BOOKS } from '../../src/content/books.js';
import { enemyExp, TEAM_SIZE } from '../../src/content/economy.js';
import { ELEMENTS } from '../../src/content/elements.js';
import { MASTERY_AT, NO_MARKS } from '../../src/content/mastery.js';
import { ERRANDS, KINDRED, lastsFor, MILL_LEVELS, millAt, PROGRAMS, shiftExp, wantedOn } from '../../src/content/mill.js';
import { speciesNamed } from '../../src/content/species.js';
import type { ProgramId } from '@hollowtide/contracts';
import { expToNext, levelCap } from '../../src/engine/stats.js';
import { errandLoot, forecastOf, kindredShare, lessonAt, planned, wantedFor, workedShare, type Colleague, type Conditions } from '../../src/modules/mill/shift.js';
import { learnUpTo, roomFor, teacherOf } from '../../src/modules/roster/learning.js';
import { copiesThatHelp } from '../../src/modules/roster/reading.js';

const HOUR = 3_600_000;
const NOON = new Date('2026-12-30T12:00:00Z');
const after = (hours: number) => new Date(NOON.getTime() + hours * HOUR);
const worker = (name: string, values: Partial<{ id: string; level: number; exp: number; star: number }> = {}) => ({ id: 'w', speciesId: speciesNamed(name).id, level: 20, exp: 0, star: 3, ...values });
const alone: Conditions = { ceiling: 90, millLevel: 1, marks: NO_MARKS, colleagues: [] };
const shift = (program: ProgramId = 'wheel', hours = 8, id = 'w', start = NOON) => planned(id, program, hours, 1, start);
const colleague = (name: string, from: number, hours: number): Colleague => ({ ...shift('wheel', hours, name, after(from)), speciesId: speciesNamed(name).id });

describe('learning without a fight', () => {
  it('has room up to the ceiling, or to what its stars allow', () => {
    expect(roomFor({ level: 5, exp: 30, star: 1 }, 7)).toBe(expToNext(5) + expToNext(6) - 30);
    expect(roomFor({ level: 5, exp: 0, star: 1 }, 5)).toBe(0);
    expect(roomFor({ level: 9, exp: 40, star: 1 }, 5)).toBe(0);
    expect(roomFor({ level: levelCap(1), exp: 0, star: 1 }, 80)).toBe(0);
  });
  it('stops exactly at the ceiling, and wastes the rest', () => {
    expect(learnUpTo({ level: 5, exp: 10, star: 1 }, 7, 1e6)).toEqual({ level: 7, exp: 0, gained: expToNext(5) + expToNext(6) - 10, capped: true });
  });
  it('takes nothing away from the strongest', () => {
    expect(learnUpTo({ level: 12, exp: 55, star: 1 }, 7, 400)).toEqual({ level: 12, exp: 55, gained: 0, capped: true });
  });
  it('is the same in one piece or in two', () => {
    const once = learnUpTo({ level: 10, exp: 0, star: 2 }, 40, 900);
    const first = learnUpTo({ level: 10, exp: 0, star: 2 }, 40, 400);
    expect(learnUpTo({ ...first, star: 2 }, 40, 500)).toMatchObject({ level: once.level, exp: once.exp });
  });
  it('is taught by the strongest who is here and is not itself', () => {
    const rows = [['a', 30], ['b', 44], ['c', 12]].map(([id, level]) => ({ id: id as string, speciesId: 1, level: level as number }));
    expect(teacherOf(rows, new Map())!.id).toBe('b');
    expect(teacherOf(rows, new Map(), 'b')!.id).toBe('a');
    expect(teacherOf(rows, new Map([['b', NOON]]), 'a')!.id).toBe('c');
    expect(teacherOf([rows[0]!], new Map(), 'a')).toBeNull();
  });
});

describe('the wheel', () => {
  it.each([5, 10, 20, 40, 60, 90])('is worth six to eight fights a night at level %i', (level) => {
    const fight = TEAM_SIZE * enemyExp(level);
    for (const [millLevel] of MILL_LEVELS.entries()) {
      const night = shiftExp('wheel', 8, level, millLevel + 1) / fight;
      expect(night).toBeGreaterThanOrEqual(5.99);
      expect(night).toBeLessThanOrEqual(8);
    }
  });
  it('pays by the hour', () => {
    expect(Math.abs(shiftExp('wheel', 8, 20, 1) - 8 * shiftExp('wheel', 1, 20, 1))).toBeLessThanOrEqual(4);
    expect([-1, 0, 2, 8, 30].map((hours) => workedShare(shift(), after(hours)))).toEqual([0, 0, 0.25, 1, 1]);
    const half = lessonAt(shift(), worker('Dewmote'), alone, after(4)).gained;
    expect(half).toBe(Math.round(shiftExp('wheel', 8, 20, 1) / 2));
  });
  it('never lifts anybody above the ceiling', () => {
    expect(lessonAt(shift(), worker('Dewmote', { level: 10 }), { ...alone, ceiling: 11 }, after(8))).toMatchObject({ level: 11, exp: 0, capped: true });
    expect(forecastOf(shift(), worker('Dewmote', { level: 30 }), { ...alone, ceiling: 30 })).toMatchObject({ exp: 0, levelTo: 30, capped: true });
  });
  it('teaches a family that knows itself a quarter more', () => {
    const [, at] = MASTERY_AT.find(([rank]) => rank === 4)!;
    const plain = lessonAt(shift(), worker('Dewmote'), alone, after(8)).gained;
    expect(lessonAt(shift(), worker('Dewmote'), { ...alone, marks: { echoes: 0, earned: at } }, after(8)).gained).toBe(Math.round(plain * 1.25));
  });
  it('goes easier beside somebody of its element, for as long as both are there', () => {
    const tide = speciesNamed('Dewmote');
    expect([tide, speciesNamed('Brinepup')].every(({ elements }) => elements.includes('tide'))).toBe(true);
    const beside = (...others: Colleague[]) => kindredShare(shift(), tide.id, others);
    expect(beside(colleague('Brinepup', 0, 8))).toBe(1);
    expect(beside(colleague('Brinepup', 6, 8))).toBe(0.25);
    expect(beside(colleague('Brinepup', -4, 4))).toBe(0);
    expect(beside(colleague('Cinderkid', 0, 8))).toBe(0);
    expect(beside({ ...colleague('Brinepup', 0, 8), creatureId: 'w' })).toBe(0);
    const [plain, kin] = [[], [colleague('Brinepup', 0, 8)]].map((colleagues) => lessonAt(shift(), worker('Dewmote'), { ...alone, colleagues }, after(8)).gained);
    expect(kin).toBe(Math.round(plain! * (1 + KINDRED)));
  });
});

describe('the other two', () => {
  it('songs promise an echo, and teach far less than the wheel', () => {
    expect(forecastOf(shift('songs'), worker('Dewmote'), alone).also).toContain('1 echo');
    expect(shiftExp('songs', 8, 30, 1)).toBeLessThan(shiftExp('wheel', 8, 30, 1) / 3);
  });
  it('errands bring treats and dust, half as much again for the one who is asked for', () => {
    const errand = shift('errands', 4);
    const asked = wantedFor(errand);
    const [wanted, other] = [true, false].map((yes) => ['Dewmote', 'Cinderkid', 'Kitelet', 'Quarrat', 'Hopfuse', 'Erminkle', 'Nudibrat', 'Mopewing', 'Lampinch', 'Thimbloom'].find((name) => speciesNamed(name).elements.includes(asked) === yes)!);
    const treats = ({ dust: _, notes: __, ...rest }: ReturnType<typeof errandLoot>) => Object.values(rest).reduce((sum, amount) => sum + amount, 0);
    const [more, less] = [wanted!, other!].map((name) => errandLoot(errand, worker(name), () => 0.99));
    expect([treats(less!), less!.dust, less!.notes]).toEqual([ERRANDS.treats, ERRANDS.dust, undefined]);
    expect([treats(more!), more!.dust]).toEqual([ERRANDS.treats * ERRANDS.wanted, ERRANDS.dust * ERRANDS.wanted]);
    expect(errandLoot(errand, worker(other!), () => 0.1).notes).toBe(1);
  });
  it('asks for every element in turn, never the same two days running', () => {
    const days = Array.from({ length: 40 }, (_, day) => wantedOn(20_000 + day));
    expect(new Set(days).size).toBe(ELEMENTS.length);
    days.slice(1).forEach((element, i) => expect(element).not.toBe(days[i]));
  });
});

describe('the building', () => {
  it('grows as the table says', () => {
    expect(MILL_LEVELS.map(({ places }) => places)).toEqual([1, 2, 2, 3, 4]);
    expect(MILL_LEVELS.map(({ cost }) => cost.dust ?? 0)).toEqual([0, 200, 450, 900, 1600]);
    expect(PROGRAMS.map(({ id, from }) => [id, from])).toEqual([['wheel', 1], ['errands', 2], ['songs', 3]]);
    expect([lastsFor(8, 4), lastsFor(8, 5)]).toEqual([8 * HOUR, 6.4 * HOUR]);
    expect(millAt(9)).toBe(MILL_LEVELS.at(-1));
  });
});

describe('reading aloud', () => {
  it('uses only what helps', () => {
    expect(copiesThatHelp('log', 5, 1500, BOOKS.log.exp)).toBe(2);
    expect(copiesThatHelp('log', 1, 1500, BOOKS.log.exp)).toBe(1);
    expect(copiesThatHelp('memoir', 3, 2999, BOOKS.memoir.exp)).toBe(0);
  });
  it('lets the last loose page run over', () => {
    expect(copiesThatHelp('notes', 9, 1, BOOKS.notes.exp)).toBe(1);
    expect(copiesThatHelp('notes', 9, 301, BOOKS.notes.exp)).toBe(3);
  });
});

