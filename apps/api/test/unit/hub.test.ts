import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LiveEvent } from '@hollowtide/contracts';
import { Hub } from '../../src/live/hub.js';

const lineFor = () => {
  const got: LiveEvent[] = [];
  return { got, send: (event: LiveEvent) => void got.push(event), end: vi.fn() };
};
const news: [string, boolean][] = [];
let hub: Hub;
beforeEach(() => {
  vi.useFakeTimers();
  news.length = 0;
  hub = new Hub(3000);
  hub.watch((...change) => news.push(change));
});
afterEach(() => vi.useRealTimers());

describe('who is here', () => {
  it('ignores a short blip, and notices a real absence', () => {
    const hangUp = hub.connect('a', lineFor());
    hangUp();
    vi.advanceTimersByTime(2000);
    const again = hub.connect('a', lineFor());
    vi.advanceTimersByTime(10_000);
    expect(news).toEqual([['a', true]]);
    again();
    expect(hub.isPresent('a')).toBe(true);
    vi.advanceTimersByTime(3000);
    expect(news).toEqual([['a', true], ['a', false]]);
    expect(hub.isPresent('a')).toBe(false);
  });

  it('stays present while one tab is left', () => {
    const [first, second] = [hub.connect('a', lineFor()), hub.connect('a', lineFor())];
    first();
    first();
    vi.advanceTimersByTime(10_000);
    expect(hub.isPresent('a')).toBe(true);
    second();
    vi.advanceTimersByTime(10_000);
    expect(hub.isPresent('a')).toBe(false);
  });

  it('sends to every tab, and closes the oldest beyond four', () => {
    const lines = Array.from({ length: 5 }, lineFor);
    for (const line of lines) hub.connect('a', line);
    hub.send('a', { t: 'changed', what: 'lobby' });
    hub.send('b', { t: 'changed', what: 'lobby' });
    expect(lines[0]!.got).toEqual([{ t: 'replaced' }]);
    expect(lines[0]!.end).toHaveBeenCalledOnce();
    for (const line of lines.slice(1)) expect(line.got).toEqual([{ t: 'changed', what: 'lobby' }]);
  });
});
