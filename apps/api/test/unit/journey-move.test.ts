import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Feature } from '@hollowtide/contracts';
import { JOURNEY, OPEN_WATER, openAt } from '../../src/content/journey.js';

const SQL = readFileSync(new URL('../../migrations/0003_undertow.sql', import.meta.url), 'utf8');
const MOVED = new Map([...SQL.matchAll(/WHEN (\d+) THEN (\d+)/g)].map(([, from, to]) => [Number(from), Number(to)]));
// What each step opened before the drills came
const BEFORE: Feature[][] = [
  ['cove'], ['starter'], ['care'], ['harbour', 'adventure'], ['encounter', 'collection', 'captain'], ['journal', 'almanac'], ['bonds'], [], ['arena'], [], ['evolution', 'tower'], OPEN_WATER,
];

describe('players from before the drills', () => {
  it.each(BEFORE.map((_, step) => step))('lose nothing they had at step %i', (step) => {
    const had = BEFORE.slice(0, step + 1).flat();
    expect(openAt(MOVED.get(step) ?? step)).toEqual(expect.arrayContaining(had));
  });
  it('are never sent back, and stay done when they were done', () => {
    const places = BEFORE.map((_, step) => MOVED.get(step) ?? step);
    expect(places).toEqual([...places].sort((a, b) => a - b));
    expect(places.at(-1)).toBe(JOURNEY.length);
  });
});
