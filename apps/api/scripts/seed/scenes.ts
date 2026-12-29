import { eq } from 'drizzle-orm';
import { ISLANDS } from '../../src/content/islands.js';
import { JOURNEY } from '../../src/content/journey.js';
import { WARDEN_BEASTS, WILD_SPECIES } from '../../src/content/species.js';
import { goalClaims, players } from '../../src/db/schema.js';
import { saveProgress } from '../../src/modules/deep/progress.js';
import { count, seenKey, winsKey } from '../../src/modules/journal/counters.js';
import { befriend, finish, fund, type Scene } from './parts.js';

export const SCENES: Scene[] = [
  {
    username: 'evolver', shows: 'a driftkin ready for every kind of path, three of them with two ways open, and Jackafuse and Nudibrute before their trials',
    async build(tx, playerId) {
      await befriend(tx, playerId, [
        { name: 'Brinehelm', level: 36, great: 'passed', memories: { knockouts: 25, wins: 20 } }, { name: 'Slagbuck', level: 36, great: 'passed', memories: { reactions: 12, wins: 9 } }, { name: 'Lampincer', level: 36, great: 'passed' },
        { name: 'Jackafuse', level: 36, great: 'waiting', memories: { storms: 5 } }, { name: 'Nudibrute', level: 33, great: 'waiting' },
        { name: 'Brinepup', level: 16, memories: { wins: 8 } }, { name: 'Dewmote', level: 14 }, { name: 'Quarrat', level: 15, memories: { guards: 12 } }, { name: 'Kettlewren', level: 22, memories: { heats: 3 } },
        { name: 'Lurelet', level: 25 }, { name: 'Erminence', level: 36, great: 'passed', rank: 3 }, { name: 'Cairnox', level: 36, great: 'passed', memories: { long: 8 } }, { name: 'Brambloom', level: 36, great: 'passed', memories: { struck: 120 } },
        { name: 'Prismite', level: 9 }, { name: 'Halcyora', level: 12 },
      ]);
      await finish(tx, playerId, ISLANDS.length);
      await tx.update(players).set({ towerBest: 15 }).where(eq(players.id, playerId));
      await fund(tx, playerId, { draw: 10, shell: 10, dust: 2000, shard: 100, bell: 2, wick: 2, glass: 2, feather: 2, drop: 2, amber: 6, notes: 8, log: 3, memoir: 1 });
    },
  },
  {
    username: 'seeker', shows: 'paths as hints, half known and known; Brinepup is one win away from changing',
    async build(tx, playerId) {
      await befriend(tx, playerId, [
        { name: 'Brinepup', level: 16, memories: { wins: 7 } }, { name: 'Slagbuck', level: 28, memories: { reactions: 5 } }, { name: 'Brambloom', level: 30, star: 2, memories: { struck: 64 } },
        { name: 'Nudibrute', level: 19 }, { name: 'Jackafuse', level: 33, memories: { storms: 2, lastStanding: 1 } }, { name: 'Lurelet', level: 8 },
      ]);
      await finish(tx, playerId, 1);
      await fund(tx, playerId, { draw: 5, shell: 6, dust: 60, bell: 1 });
    },
  },
  {
    username: 'reader', shows: 'Almanac pages at every knowledge level, beasts, one milestone claimed and one ready',
    async build(tx, playerId) {
      const [friends, strangers] = [WILD_SPECIES.slice(0, 26), WILD_SPECIES.slice(26, 38)];
      await befriend(tx, playerId, friends.map(({ name }, i) => [{ name, level: 5 }, { name, level: 20 + i }, { name, level: 32, star: 3 }][i % 3]!));
      await count(tx, playerId, Object.fromEntries([
        ...strangers.map(({ id }) => [seenKey(id), 1]), ...friends.map(({ id }, i) => [winsKey(id), i]),
        ...WARDEN_BEASTS.slice(0, 4).flatMap(({ id }, i) => [[seenKey(id), 1], ...(i ? [[winsKey(id), i === 3 ? 8 : 2 * i - 1]] : [])]),
      ]));
      await tx.insert(goalClaims).values({ playerId, goalId: 'almanac:10' });
      await finish(tx, playerId, 2);
      await fund(tx, playerId, { draw: 10, shell: 10, pearl: 4, dust: 300 });
    },
  },
  {
    username: 'newcomer', shows: 'one young friend, an almost empty Almanac',
    async build(tx, playerId) {
      await befriend(tx, playerId, [{ name: 'Cinderkid', level: 3 }]);
      await fund(tx, playerId, { draw: 5, reed: 5, dust: 40 });
    },
  },
  {
    username: 'paddler', shows: 'the Undertow just opened, nobody met yet',
    async build(tx, playerId) {
      await befriend(tx, playerId, [{ name: 'Brinehelm', level: 13 }, { name: 'Slagbuck', level: 13 }, { name: 'Lampincer', level: 12 }, { name: 'Lurelet', level: 11 }]);
      await finish(tx, playerId, 1);
      await tx.update(players).set({ journeyStep: JOURNEY.length }).where(eq(players.id, playerId));
      await fund(tx, playerId, { draw: 5, dust: 200 });
    },
  },
  {
    username: 'diver', shows: 'the Undertow half explored: one Sleeper settled twice and restless again, one tried, one new, two out of reach',
    async build(tx, playerId) {
      await befriend(tx, playerId, [{ name: 'Brinehelm', level: 34 }, { name: 'Slagbuck', level: 34 }, { name: 'Lampincer', level: 33 }, { name: 'Inkeeper', level: 20 }, { name: 'Erminence', level: 32 }, { name: 'Cairnox', level: 30 }]);
      await finish(tx, playerId, 3);
      await saveProgress(tx, playerId, { sleeperId: 'harrowhull', depth: 2, tries: 4, wins: 2, seen: ['phase2', 'phase3'], feats: ['harrowhull-dry'], best: { 1: 9, 2: 14 } });
      await saveProgress(tx, playerId, { sleeperId: 'axolullaby', depth: 0, tries: 1, wins: 0, seen: [], feats: [], best: {} });
      await tx.update(players).set({ flag: { id: 'harrowhull', gilded: false }, journeyStep: JOURNEY.length }).where(eq(players.id, playerId));
      await fund(tx, playerId, { draw: 10, dust: 900, shard: 60 });
    },
  },
];
