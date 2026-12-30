import { afterEach, expect, it, vi } from 'vitest';
import { allowance } from '../../src/http/limits.js';

afterEach(() => void vi.useRealTimers());

it('allows the first few in every window', () => {
  vi.useFakeTimers();
  const allowed = allowance(2, 1000);
  expect([allowed(), allowed(), allowed()]).toEqual([true, true, false]);
  vi.advanceTimersByTime(1001);
  expect(allowed()).toBe(true);
});
