import { describe, expect, it } from 'vitest';
import { SLEEPERS, TWISTS } from '../../src/content/sleepers.js';
import { weekOf } from '../../src/modules/journal/calendar.js';
import { NOBODY_YET, restlessOf } from '../../src/modules/deep/progress.js';

const WEEK = 7 * 86_400_000;
const FIRST = Date.UTC(2026, 11, 21);
const weeks = (count: number, beaten: number) => Array.from({ length: count }, (_, i) =>
  restlessOf((id) => ({ ...NOBODY_YET(id), depth: SLEEPERS.findIndex((def) => def.id === id) < beaten ? 1 : 0 }), weekOf(new Date(FIRST + i * WEEK)))!);

describe('the one that cannot sleep this week', () => {
  it('is nobody as long as nobody was beaten', () => {
    expect(restlessOf(NOBODY_YET)).toBeNull();
  });
  it.each([1, 2, 3, 4, 5])('gives each of %i beaten ones every twist in time', (beaten) => {
    const seen = new Set(weeks(beaten * TWISTS.length, beaten).map(({ id, twist }) => `${id} ${twist.id}`));
    expect(seen.size).toBe(beaten * TWISTS.length);
  });
  it('is never the same as the week before, once there are two', () => {
    const ids = weeks(20, 2).map(({ id }) => id);
    expect(ids.slice(1).some((id, i) => id === ids[i])).toBe(false);
  });
});
