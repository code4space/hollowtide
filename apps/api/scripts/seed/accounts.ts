import { eq } from 'drizzle-orm';
import type { VowId } from '@hollowtide/contracts';
import { rankOf, RANKS, TOP_AFFINITY } from '../../src/content/affinity.js';
import { EVOLUTIONS, type EvolutionNeed, type EvolutionPath } from '../../src/content/evolutions.js';
import { ISLANDS } from '../../src/content/islands.js';
import { JOURNEY } from '../../src/content/journey.js';
import { MASTERY_AT } from '../../src/content/mastery.js';
import { MILL_LEVELS } from '../../src/content/mill.js';
import { GROWN_LEVEL } from '../../src/content/places.js';
import { SLEEPERS } from '../../src/content/sleepers.js';
import { SPECIES, speciesNamed, WILD_SPECIES, youngest } from '../../src/content/species.js';
import { trialOf, VOWS } from '../../src/content/trials.js';
import type { Tx } from '../../src/db/client.js';
import { encounters, players, trails } from '../../src/db/schema.js';
import { RESOURCES, type Amounts } from '../../src/economy/ledger.js';
import { LEVELS_PER_STAR, MAX_STAR } from '../../src/engine/stats.js';
import { saveProgress } from '../../src/modules/deep/progress.js';
import { count, findKey, seenKey, winsKey } from '../../src/modules/journal/counters.js';
import { gainEchoes } from '../../src/modules/roster/mastery.js';
import { befriend, finish, fund, type Friend, type Scene } from './parts.js';

const everything = (amount: number): Amounts => Object.fromEntries(RESOURCES.map((resource) => [resource, amount]));
const FAMILIES = [...new Set(SPECIES.map((species) => youngest(species).id))];
const update = (tx: Tx, playerId: string, values: Partial<typeof players.$inferInsert>) => tx.update(players).set(values).where(eq(players.id, playerId));
// Every island, every door
async function openWorld(tx: Tx, playerId: string) {
  await finish(tx, playerId, ISLANDS.length);
  await count(tx, playerId, { battlesWon: 60, wardensBeaten: ISLANDS.length });
  await update(tx, playerId, { journeyStep: JOURNEY.length, wins: 60 });
}

// The traces a need looks for on the creature itself
function traceOf(need: EvolutionNeed): Partial<Friend> {
  switch (need.kind) {
    case 'level': return { level: need.target };
    case 'star': return { star: need.target };
    case 'rank': return { rank: need.target };
    case 'bond': return { affinity: RANKS[need.target]!.at };
    case 'memory': return { memories: { [need.memory]: need.target } };
    case 'fed': return { care: { fed: { [need.taste]: need.target } } };
    case 'trial': return { trials: { [need.into]: { tries: 1, passed: true } } };
    default: return {};
  }
}
function readyFor({ from, needs }: EvolutionPath, without?: EvolutionNeed['kind']): Friend {
  const traces = needs.filter(({ kind }) => kind !== without).map(traceOf);
  const friend: Friend = Object.assign({ name: from.name, level: 1 }, ...traces);
  const star = Math.max(friend.star ?? 1, Math.ceil(friend.level / LEVELS_PER_STAR));
  const [memories, care] = [traces.map((trace) => trace.memories), traces.map((trace) => trace.care)];
  // Echoes of that trust were paid long ago
  return { ...friend, star, memories: Object.assign({}, ...memories), care: Object.assign({ echoed: rankOf(friend.affinity ?? 0) }, ...care) };
}
const beforeTheVow = (vow: VowId) => EVOLUTIONS.find(({ to }) => trialOf(to.id)?.vow === vow)!;
const GUARDS: Friend[] = ['Halcyora', 'Thunderjack', 'Hibernaut'].map((name) => ({ name, level: 60, rank: 3, affinity: 60 }));

const TEAM_BENCH = [
  'Maelshield', 'Slagbuck', 'Lampincer', 'Kettlewren', 'Brambloom', 'Erminence', 'Cairnox', 'Krakenopy', 'Vixtinguish', 'Loominous', 'Elephanfare', 'Buoyant',
  'Medusong', 'Toadstork', 'Nimbaram', 'Jackafuse', 'Floemperor', 'Glasshush', 'Tumbleslate', 'Cupidkodok', 'Nyamelody', 'Nyumbra', 'Breadnought', 'Capybarrow', 'Hibernaut',
  'Fumigator', 'Scorpylon', 'Egretful', 'Eiderdowager', 'Mallardroit', 'Wombattery', 'Dragonflute',
];

export const ACCOUNTS: Scene[] = [
  { username: 'fresh', shows: 'a brand-new player: the whole guided start, from the first step on the shore', build: async () => {} },
  {
    username: 'god', shows: 'everything at once: every Familiar at its peak, every place open, more of everything than anybody needs',
    async build(tx, playerId) {
      const top = MAX_STAR * LEVELS_PER_STAR;
      const strongest = ['Breadnought', 'Telescopard', 'Cupidkodok'];
      const others = SPECIES.map(({ name }) => name).filter((name) => !strongest.includes(name));
      await befriend(tx, playerId, [...strongest, ...others].map((name) => ({ name, level: top, rank: 5, roleSkillRank: 5, elementSkillRank: 5, affinity: TOP_AFFINITY })));
      await openWorld(tx, playerId);
      await count(tx, playerId, Object.fromEntries(SPECIES.map(({ id }) => [winsKey(id), 60])));
      for (const { id: sleeperId } of SLEEPERS) await saveProgress(tx, playerId, { sleeperId, depth: 3, tries: 3, wins: 3, seen: [], feats: [], best: {} });
      for (const family of FAMILIES) await gainEchoes(tx, playerId, family, 60);
      await fund(tx, playerId, everything(9_999));
      await update(tx, playerId, { towerBest: 100, millLevel: MILL_LEVELS.length });
    },
  },
  {
    username: 'evolve', shows: 'one Familiar ready for each of the evolution paths, and six that still have a trial to pass, one for every kind of vow',
    async build(tx, playerId) {
      const vows = (Object.keys(VOWS) as VowId[]).map(beforeTheVow);
      await befriend(tx, playerId, [...GUARDS, ...vows.map((path) => readyFor(path, 'trial')), ...EVOLUTIONS.map((path) => readyFor(path))]);
      await openWorld(tx, playerId);
      const finds = EVOLUTIONS.flatMap(({ needs }) => needs.flatMap((need) => (need.kind === 'find' ? [need.find] : [])));
      await count(tx, playerId, Object.fromEntries(finds.map((id) => [findKey(id), 1])));
      for (const family of new Set(EVOLUTIONS.map(({ from }) => youngest(from).id))) await gainEchoes(tx, playerId, family, 40);
      await fund(tx, playerId, { ...everything(60), dust: 30_000, shard: 2_000 });
      await update(tx, playerId, { towerBest: 60, millLevel: 3 });
    },
  },
  {
    username: 'summon', shows: 'all three hollows with hundreds of searches; a grown Familiar, a duplicate and a stranger are already on their way',
    async build(tx, playerId) {
      const known = WILD_SPECIES.filter(({ tier }) => tier <= 5).slice(0, 34);
      await befriend(tx, playerId, known.map(({ name }, i) => ({ name, level: 40 - i })));
      await openWorld(tx, playerId);
      // One family at each rank of mastery
      for (const [i, [, at]] of MASTERY_AT.entries()) await gainEchoes(tx, playerId, youngest(known[i]!).id, at);
      // All of them live at the Reed Hollow, only the second is owned
      const [grown, twin, stranger, lost] = ['Nudibrute', 'Kettlewren', 'Capybarrow', 'Glasshush'].map((name) => speciesNamed(name).id);
      await tx.insert(trails).values({ playerId, speciesId: lost!, escapes: 2 });
      const guests = [{ speciesId: grown!, grownLevel: GROWN_LEVEL }, { speciesId: twin! }, { speciesId: stranger! }];
      const now = Date.now();
      await tx.insert(encounters).values(guests.map((guest, i) => ({ ...guest, playerId, place: 'glade' as const, status: i ? 'waiting' as const : 'open' as const, createdAt: new Date(now + i) })));
      await count(tx, playerId, Object.fromEntries(guests.map(({ speciesId }) => [seenKey(speciesId), 1])));
      await fund(tx, playerId, { draw: 600, reed: 300, shell: 200, pearl: 150, moon: 80, dust: 6_000, shard: 600, amber: 5 });
    },
  },
  {
    username: 'teams', shows: 'a wide crew around level 50 for all eight strategies, trying teams out, comparing them, and the first mate',
    async build(tx, playerId) {
      await befriend(tx, playerId, TEAM_BENCH.map((name, i) => ({ name, level: 56 - (i % 5) * 3, rank: 1 + (i % 4), roleSkillRank: 1 + (i % 3), elementSkillRank: 1 + ((i + 1) % 3), affinity: 60 })));
      await openWorld(tx, playerId);
      await saveProgress(tx, playerId, { sleeperId: 'harrowhull', depth: 1, tries: 2, wins: 1, seen: [], feats: [], best: {} });
      await fund(tx, playerId, { ...everything(20), draw: 40, dust: 8_000, shard: 600 });
      await update(tx, playerId, { towerBest: 20, millLevel: 3 });
    },
  },
];
