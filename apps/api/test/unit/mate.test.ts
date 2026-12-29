import { describe, expect, it } from 'vitest';
import type { Stance } from '@hollowtide/contracts';
import { BY_HAND, NOTES, noteFor, opensWith, STANCES, type Reason } from '../../src/content/mate.js';

const REASONS = Object.keys(NOTES) as Reason[];
const TEXTS = [...Object.values(NOTES).flat(), ...Object.values(BY_HAND), ...STANCES.flatMap(({ name, text }) => [name, text])];

describe('what the first mate says', () => {
  it.each(REASONS)('has several ways to say "%s", and never the same twice in a row', (reason) => {
    const said = Array.from({ length: 7 }, (_, nth) => noteFor(reason, { me: 'Brinepup', about: 'Slagmaw' }, nth));
    expect(new Set(NOTES[reason]).size).toBeGreaterThan(1);
    for (const [i, line] of said.slice(1).entries()) expect(line).not.toBe(said[i]);
  });
  it('names whom it means, and starts like a sentence', () => {
    for (const reason of REASONS) {
      for (const [nth] of NOTES[reason].entries()) {
        const line = noteFor(reason, { me: 'Brinepup', about: null }, nth);
        expect(line).not.toMatch(/[{}]|undefined|null/);
        expect(line).toMatch(/^[A-Z]/);
      }
    }
  });
  it('keeps to short lines, without numbers or long dashes', () => {
    for (const text of TEXTS) {
      expect(text.length, text).toBeLessThan(80);
      expect(text).not.toMatch(/\d|\u2014/);
    }
  });
  it('never uses one line for two reasons', () => {
    const lines = Object.values(NOTES).flat();
    expect(new Set(lines).size).toBe(lines.length);
  });
});

describe('the four orders', () => {
  it('open from the start, but for the one about great beasts', () => {
    const byId = Object.fromEntries(STANCES.map((stance) => [stance.id, stance])) as Record<Stance, (typeof STANCES)[number]>;
    expect(STANCES.filter(({ wardens }) => wardens === 0).map(({ id }) => id)).toEqual(['balanced', 'aggressive', 'defensive']);
    expect(opensWith(byId.boss)).toBe('Beat 3 Wardens');
    expect(STANCES.map(({ name }) => name)).toEqual(['Keep steady', 'Press on', 'Hold the line', 'Mind the beast']);
  });
});
