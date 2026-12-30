import { describe, expect, it } from 'vitest';
import type { CareAct } from '@hollowtide/contracts';
import { COMPANIONS, companionOf, natureOf, type Companion } from '../../src/content/companions.js';
import { findIsland } from '../../src/content/islands.js';
import { MEMORY_TEXT } from '../../src/content/memories.js';
import { NATURE_IDS, NATURES } from '../../src/content/natures.js';
import { SPECIES, WARDEN_BEASTS, youngest } from '../../src/content/species.js';
import { FOOD_IDS, GIFT_IDS } from '../../src/content/treats.js';

const everybody = Object.entries(COMPANIONS);
const ACTS: CareAct[] = ['pet', 'feed', 'play', 'talk', 'rest', 'gift', 'practise'];
const linesOf = (companion: Companion): string[] => [
  ...Object.values(companion.acts), companion.refuses, ...companion.talk, companion.errand.text, companion.errand.done, companion.page.hint, companion.page.text,
  ...[companion.emote, companion.idle, companion.greeting, companion.accessory, companion.skin, companion.voice].map(({ text }) => text),
  ...companion.scenes.flatMap(({ lines }) => lines.map(({ text }) => text)),
];
const times = <T>(values: T[]) => [...Map.groupBy(values, (value) => value).values()].map(({ length }) => length);

describe('who they are', () => {
  it('knows one companion for every family, and no strangers', () => {
    const families = new Set(SPECIES.map((species) => youngest(species).name.toLowerCase()));
    expect(Object.keys(COMPANIONS).sort()).toEqual([...families].sort());
    for (const species of SPECIES) expect(companionOf(species), species.name).toBe(COMPANIONS[youngest(species).name.toLowerCase()]);
    for (const beast of WARDEN_BEASTS) expect(natureOf(beast)).toBeNull();
  });
  it.each(everybody)('gives %s a life that makes sense', (_, companion) => {
    expect(NATURE_IDS).toContain(companion.nature);
    expect(companion.loves).not.toBe(companion.dislikes);
    // Always welcome, so nobody is ever stuck
    expect(['feed', 'talk']).not.toContain(companion.dislikes);
    expect(findIsland(companion.home)).toBeDefined();
    expect(Object.keys(companion.acts).sort()).toEqual([...ACTS].sort());
    const { need } = companion.errand;
    if ('memory' in need) expect(MEMORY_TEXT).toHaveProperty(need.memory);
    if ('visit' in need) expect(findIsland(need.visit)).toBeDefined();
    if ('care' in need) expect(need.care).not.toBe(companion.dislikes);
    expect(need.target).toBeGreaterThan(0);
  });
  it('has somebody for every food, present and nature', () => {
    const companions = everybody.map(([, companion]) => companion);
    expect(new Set(companions.map(({ food }) => food)).size).toBe(FOOD_IDS.length);
    expect(new Set(companions.map(({ gift }) => gift)).size).toBe(GIFT_IDS.length);
    expect(new Set(companions.map(({ nature }) => nature)).size).toBe(NATURE_IDS.length);
    expect(Math.max(...times(companions.map(({ loves }) => loves)))).toBeLessThan(companions.length / 3);
  });
});

describe('how they are written', () => {
  it('never says the same thing about two of them', () => {
    const lines = everybody.flatMap(([, companion]) => linesOf(companion));
    expect(lines.filter((line, i) => lines.indexOf(line) !== i)).toEqual([]);
    for (const part of ['emote', 'idle', 'greeting', 'accessory', 'skin', 'voice'] as const) {
      const names = everybody.map(([, companion]) => companion[part].name);
      expect(names.filter((name, i) => names.indexOf(name) !== i), part).toEqual([]);
    }
  });
  it.each(everybody)('keeps the lines about %s short, calm and free of its name', (name, companion) => {
    const names = SPECIES.filter((species) => youngest(species).name.toLowerCase() === name).map((species) => species.name);
    for (const line of linesOf(companion)) {
      expect(line).not.toMatch(/[\u2013\u2014!]/);
      expect(line.trim()).toBe(line);
      // Only its own book may use its name
      if (line !== companion.page.text) expect(names.filter((own) => line.includes(own))).toEqual([]);
    }
    for (const act of ACTS) expect(companion.acts[act].length, act).toBeLessThanOrEqual(150);
    expect(companion.page.text.split(' ').length).toBeLessThanOrEqual(95);
    for (const { lines } of companion.scenes) expect(lines.length).toBeGreaterThanOrEqual(3);
  });
  it('explains every nature and its knack', () => {
    for (const { text, knack, bored, wants } of Object.values(NATURES)) {
      for (const line of [text, knack.text, bored]) expect(line).not.toMatch(/[\u2013\u2014!]/);
      expect(wants.length).toBeGreaterThan(0);
    }
  });
});
