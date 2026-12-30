import { describe, expect, it } from 'vitest';
import { HOLLOW_TALES } from '../../src/content/tales/hollows.js';
import { MILL_TALES, READ_LINES } from '../../src/content/tales/mill.js';
import { TRIAL_TALES, trialTaleOf } from '../../src/content/tales/trials.js';
import { SPECIES } from '../../src/content/species.js';

const TRIAL_TIER = 6;
const hollows = Object.entries(HOLLOW_TALES);
const programs = Object.entries(MILL_TALES);
const trials = Object.entries(TRIAL_TALES);
const everyLine = [
  ...hollows.flatMap(([, { arrival, finds }]) => [...arrival.map(({ text }) => text), ...finds]),
  ...programs.flatMap(([, { done, early }]) => [...done, ...early]), ...READ_LINES,
  ...trials.flatMap(([, { name, text }]) => [name, text]),
];
const sentences = (text: string) => text.split(/[.?](?:\s|$)/).filter(Boolean).length;

describe('the small stories', () => {
  it('keep to the voice, and never repeat themselves', () => {
    for (const line of everyLine) {
      expect(line).not.toMatch(/[\u2013\u2014\u2018\u2019\u201c\u201d!]/);
      expect(line.trim()).toBe(line);
    }
    expect(everyLine.filter((line, i) => everyLine.indexOf(line) !== i)).toEqual([]);
  });
  it.each(hollows)('of the hollow %s begin with an arrival and go on for many days', (_, { arrival, finds }) => {
    expect(arrival.length).toBeGreaterThanOrEqual(2);
    expect(arrival.length).toBeLessThanOrEqual(4);
    expect(finds.length).toBeGreaterThanOrEqual(12);
    for (const find of finds) {
      expect(sentences(find), find).toBe(1);
      expect(find.length, find).toBeLessThanOrEqual(180);
    }
  });
  it.each(programs)('of the mill have a line for whoever comes home from %s', (_, { done, early }) => {
    expect(done.length).toBeGreaterThanOrEqual(10);
    expect(early.length).toBeGreaterThanOrEqual(4);
  });
  it('know ten ways to be read to', () => expect(READ_LINES.length).toBeGreaterThanOrEqual(10));
});

describe('the reflections', () => {
  const great = SPECIES.filter(({ tier, evolvesFrom }) => tier >= TRIAL_TIER && evolvesFrom !== null).map(({ name }) => name);
  it('wait for every great form, and for nobody else', () => {
    expect(Object.keys(TRIAL_TALES).sort()).toEqual([...great].sort());
  });
  it.each(trials)('of %s is two or three sentences and does not say its name', (name, tale) => {
    expect(trialTaleOf(name)).toBe(tale);
    expect(sentences(tale.text)).toBeGreaterThanOrEqual(2);
    expect(sentences(tale.text)).toBeLessThanOrEqual(3);
    expect(tale.text.length).toBeLessThanOrEqual(260);
    for (const { name: anybody } of SPECIES) expect(tale.text).not.toContain(anybody);
  });
});
