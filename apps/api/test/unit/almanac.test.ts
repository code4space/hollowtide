import { describe, expect, it } from 'vitest';
import { ALMANAC_MILESTONES, type Standing } from '../../src/content/almanac.js';
import { SLEEPERS } from '../../src/content/sleepers.js';
import { SPECIES, speciesNamed } from '../../src/content/species.js';
import { knowledgeOf, knowledgeView } from '../../src/modules/journal/knowledge.js';

const stranger: Standing = { met: 0, befriended: 0, wins: 0, level: 0, star: 0 };
const friend: Standing = { met: 1, befriended: 1, wins: 0, level: 1, star: 1 };
const [pup, beast] = [speciesNamed('Brinepup'), speciesNamed('Tollgrim')];

describe('knowledge', () => {
  it.each<[string, Partial<Standing>, number]>([
    ['a new friend', {}, 2], ['nine wins', { wins: 9 }, 2], ['ten wins', { wins: 10 }, 3], ['level 20', { level: 20 }, 3],
    ['thirty wins', { wins: 30 }, 4], ['3 stars alone', { star: 3 }, 2], ['level 30 alone', { level: 30 }, 3], ['3 stars and level 30', { star: 3, level: 30 }, 4],
  ])('of %s', (_, change, level) => expect(knowledgeOf(pup, { ...friend, ...change })).toBe(level));
  it('needs a meeting, then a friendship, whatever else is true', () => {
    expect(knowledgeOf(pup, stranger)).toBe(0);
    expect(knowledgeOf(pup, { ...stranger, met: 1, wins: 50, level: 90, star: 5 })).toBe(1);
  });
  it('never falls back after an evolution', () => expect(knowledgeOf(pup, friend, 4)).toBe(4));
  it('of a Warden beast grows by beating it', () => {
    expect([{}, { met: 1 }, { met: 1, wins: 1 }, { met: 1, wins: 3 }, { met: 1, wins: 8 }].map((bond) => knowledgeOf(beast, { ...stranger, ...bond }))).toEqual([0, 1, 2, 3, 4]);
  });
  it('says what comes next, without counting too far', () => {
    expect(knowledgeView(pup, { ...friend, wins: 4, level: 25 }, 3)).toEqual({ level: 3, name: 'Trusted', next: { name: 'Kindred', needs: [
      { text: 'Win battles together', progress: 4, target: 30 }, { text: 'Or bring it to 3 stars', progress: 1, target: 3 }, { text: 'and to level 30', progress: 25, target: 30 },
    ] } });
    expect(knowledgeView(pup, { ...friend, wins: 99 }, 4).next).toBeNull();
  });
});

it('pays more for each milestone, the last one for the whole book above water', () => {
  expect(ALMANAC_MILESTONES.map(({ at }) => at)).toEqual([10, 25, 40, 55, 70, 90, 111]);
  // Nobody has to go into the Undertow for the last seal
  expect(ALMANAC_MILESTONES.at(-1)!.at).toBe(SPECIES.length - SLEEPERS.length);
  const draws = ALMANAC_MILESTONES.map(({ reward }) => reward.draw!);
  expect(draws).toEqual([...draws].sort((a, b) => a - b));
});
