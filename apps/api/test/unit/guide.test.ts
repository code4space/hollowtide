import { describe, expect, it } from 'vitest';
import type { Feature, PracticeId } from '@hollowtide/contracts';
import type { Facts } from '../../src/content/goals.js';
import { getLesson } from '../../src/content/practice.js';
import { DEEDS, DRILL_STEPS, FEATURE_NAMES, FEATURES, JOURNEY, lockText, OPEN_WATER, openAt, openWith } from '../../src/content/journey.js';
import { SPECIES } from '../../src/content/species.js';
import { LANDMARKS, LANDMARKS_NEEDED, SPOTS, CORNERS } from '../../src/content/cove.js';
import { TIDES } from '../../src/content/tides.js';
import { stepFrom } from '../../src/modules/guide/progress.js';
import { lootOf } from '../../src/modules/cove/service.js';

const LOOKED = Object.keys(LANDMARKS).slice(0, LANDMARKS_NEEDED);
const facts = (values: Partial<Facts> = {}): Facts => ({
  granted: [], kin: [], owned: [], winners: [], met: new Set(), knowledge: () => 0, topLevel: 1, topStar: 1, topSignature: 1, towerBest: 0, secrets: 0,
  tally: () => 0, cared: () => 0, landmarks: [], found: () => false, bonds: () => 0, places: () => 0, camps: () => 0, finished: () => false, practised: () => false, depth: () => 0, feats: [], raised: 0, mastery: 0, visited: () => false, ...values,
});

describe('the guide', () => {
  it('opens every feature exactly once', () => {
    const opened = [...JOURNEY.flatMap(({ opens }) => opens), ...OPEN_WATER, ...DEEDS.map(({ feature }) => feature)];
    expect([...opened].sort()).toEqual([...FEATURES].sort());
    expect(new Set(opened).size).toBe(opened.length);
  });
  it('starts with one place, and ends with all of them', () => {
    const veteran = facts({ kin: SPECIES, finished: () => true, tally: () => 30 });
    expect(openAt(0)).toEqual(['cove']);
    expect([...openWith(JOURNEY.length, veteran)].sort()).toEqual([...FEATURES].sort());
    expect(openWith(JOURNEY.length, facts())).toEqual(openAt(JOURNEY.length));
    expect(openWith(0, veteran)).toEqual(['cove']);
  });
  it('never asks for something behind a locked door', () => {
    const DOORS: Record<string, Feature> = { '/cove': 'cove', '/adventure': 'adventure', '/encounter': 'encounter', '/journal': 'journal', '/prepare': 'arena', '/practice': 'harbour' };
    JOURNEY.forEach(({ id, to }, at) => expect(openAt(at), id).toContain(DOORS[`/${to.split('/')[1]}`]));
    for (const [lesson, step] of Object.entries(DRILL_STEPS)) expect(openAt(JOURNEY.findIndex(({ id }) => id === step)), lesson).toContain(getLesson(lesson as PracticeId).feature);
  });
  it('teaches a thing before it asks for it', () => {
    const at = (id: string) => JOURNEY.findIndex((step) => step.id === id);
    expect(at('ropes')).toBeLessThan(at('landing'));
    expect(at('word')).toBeLessThan(at('pages'));
    expect(at('together')).toBeLessThan(at('practice'));
    expect(at('weather')).toBeLessThan(at('lamps'));
  });
  it('goes one step at a time, and past what is already done', () => {
    expect(stepFrom(0, facts())).toBe(0);
    expect(stepFrom(0, facts({ landmarks: LOOKED }))).toBe(1);
    expect(stepFrom(0, facts({ landmarks: LOOKED, kin: SPECIES.slice(0, 2) }))).toBe(2);
    expect(stepFrom(0, facts({ landmarks: LOOKED, kin: SPECIES.slice(0, 2), cared: () => 1, places: () => 1 }))).toBe(3);
    expect(stepFrom(0, facts({ landmarks: LOOKED, kin: SPECIES.slice(0, 2), cared: () => 1, places: () => 1, practised: (id) => id === 'turns' }))).toBe(6);
    expect(stepFrom(5, facts())).toBe(5);
  });
  it('says for every locked feature what to do, in short lines without numbers of steps', () => {
    for (const feature of FEATURES) expect(lockText(feature).length, FEATURE_NAMES[feature]).toBeGreaterThan(5);
    for (const { title, task, tip, lesson } of JOURNEY) {
      expect(tip.length).toBeLessThanOrEqual(130);
      for (const line of [title, task, tip, ...lesson]) expect(line).not.toMatch(/[\u2013\u2014]/);
    }
  });
});

describe('the Cove', () => {
  it('has something in each corner, and enough to look at on the first morning', () => {
    for (const { id } of CORNERS) expect(SPOTS.filter(({ corner }) => corner === id).length, id).toBeGreaterThan(1);
    expect(Object.keys(LANDMARKS).length).toBeGreaterThanOrEqual(LANDMARKS_NEEDED);
  });
  it('gives one player the same all day, and somebody else something different', () => {
    const [spot] = SPOTS;
    expect(lootOf('a', 'day:1', spot!, null)).toEqual(lootOf('a', 'day:1', spot!, null));
    const hauls = Array.from({ length: 40 }, (_, i) => JSON.stringify(lootOf(`player-${i}`, 'day:1', spot!, null)));
    expect(new Set(hauls).size).toBeGreaterThan(3);
  });
  it('changes with the tide', () => {
    const tide = (id: string) => TIDES.find((one) => one.id === id)!;
    const sum = (id: string | null) => Object.values(lootOf('a', 'day:1', SPOTS[0]!, id ? tide(id) : null)).reduce((total, amount) => total + amount, 0);
    expect(sum('fogBell')).toBe(sum(null) + 1);
    expect(lootOf('a', 'day:1', SPOTS[0]!, tide('fallingStars')).dust).toBeGreaterThan(0);
    expect(Object.keys(lootOf('a', 'day:1', SPOTS[0]!, tide('gullRaid')))).toHaveLength(1);
  });
});
