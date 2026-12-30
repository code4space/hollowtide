import { eq, sql } from 'drizzle-orm';
import type { PracticeId } from '@hollowtide/contracts';
import { CURIOUS, RANKS } from '../src/content/affinity.js';
import { STARTER_PANTRY } from '../src/content/economy.js';
import { ISLANDS, type Island } from '../src/content/islands.js';
import { JOURNEY } from '../src/content/journey.js';
import { speciesNamed } from '../src/content/species.js';
import { connect, type Tx } from '../src/db/client.js';
import { localPortOf } from '../src/db/port.js';
import { creatures, goalClaims, islandProgress, players } from '../src/db/schema.js';
import { grantReward } from '../src/economy/ledger.js';
import { careKey, count, kinKey, landmarkKey, seenKey } from '../src/modules/journal/counters.js';
import { finishGuide } from './seed/guide.js';

// npm run skip-guide -- <username>
// npm run skip-guide -- <username> <step>, stands before that step
const [username = '', until] = process.argv.slice(2);

const DRYBELL = ISLANDS[0]!;
const [YOUNG, GROWN, STRONG] = [14, 24, 28];

async function befriend(tx: Tx, playerId: string, name: string, level: number) {
  const { id: speciesId } = speciesNamed(name);
  const [player] = await tx.select({ loadout: players.loadout }).from(players).where(eq(players.id, playerId));
  const [friend] = await tx.insert(creatures).values({ playerId, speciesId, level, temperament: 'even' }).returning();
  await count(tx, playerId, { [kinKey(speciesId)]: 1, [seenKey(speciesId)]: 1 });
  await tx.update(players).set({ starterTaken: true, loadout: [...player!.loadout, friend!.id] }).where(eq(players.id, playerId));
}
const grow = (tx: Tx, playerId: string, level: number) => tx.update(creatures).set({ level }).where(eq(creatures.playerId, playerId));
async function sail(tx: Tx, playerId: string, { id: islandId, nodes }: Island, completed: boolean) {
  const cleared = nodes.filter(({ kind, hidden }) => !hidden && (completed || kind !== 'warden')).map(({ id }) => id);
  await tx.insert(islandProgress).values({ playerId, islandId, cleared, revealed: [], completed })
    .onConflictDoUpdate({ target: [islandProgress.playerId, islandProgress.islandId], set: { cleared, completed } });
}

const drill = (tx: Tx, playerId: string, id: PracticeId) =>
  tx.update(players).set({ practised: sql`array_append(${players.practised}, ${id})` }).where(eq(players.id, playerId));

// What each step leaves behind
const DONE: Record<string, (tx: Tx, playerId: string) => Promise<unknown>> = {
  ashore: (tx, id) => count(tx, id, { [landmarkKey('boat')]: 1, [landmarkKey('bell')]: 1, [landmarkKey('prints')]: 1 }),
  async partner(tx, id) {
    await befriend(tx, id, 'Cinderkid', YOUNG);
    await grantReward(tx, id, STARTER_PANTRY, 'starter', 'starter-pantry');
  },
  trust: (tx, id) => count(tx, id, { cared: 2, [careKey('pet')]: 1, [careKey('feed')]: 1 }),
  ropes: (tx, id) => drill(tx, id, 'turns'),
  landing: (tx, id) => tx.insert(islandProgress).values({ playerId: id, islandId: DRYBELL.id, cleared: [DRYBELL.start], revealed: [] }),
  company: (tx, id) => befriend(tx, id, 'Brinepup', YOUNG),
  word: (tx, id) => drill(tx, id, 'captain'),
  async pages(tx, id) {
    await count(tx, id, { goalsClaimed: 1 });
    await tx.insert(goalClaims).values({ playerId: id, goalId: 'side-perrin-second' });
  },
  wishes: (tx, id) => tx.update(creatures).set({ affinity: RANKS[CURIOUS]!.at }).where(eq(creatures.playerId, id)),
  crew: (tx, id) => befriend(tx, id, 'Thimbloom', YOUNG),
  together: (tx, id) => drill(tx, id, 'together'),
  async practice(tx, id) {
    await count(tx, id, { battlesWon: 1, arenaWon: 1 });
    await grow(tx, id, GROWN);
    await sail(tx, id, DRYBELL, false);
  },
  async tollgrim(tx, id) {
    await grow(tx, id, STRONG);
    await sail(tx, id, DRYBELL, true);
  },
  weather: (tx, id) => drill(tx, id, 'weather'),
};

async function standBefore(tx: Tx, playerId: string, step: number) {
  for (const { id } of JOURNEY.slice(0, step)) await DONE[id]?.(tx, playerId);
  await tx.update(players).set({ journeyStep: step }).where(eq(players.id, playerId));
}

const at = JOURNEY.findIndex(({ id }) => id === until);
if (until && at < 0) { console.error(`No step is called ${until}. Try ${JOURNEY.map(({ id }) => id).join(', ')}`); process.exit(1); }
// Only the throwaway database of npm run dev
const { db, close } = connect(`postgres://postgres:local@127.0.0.1:${localPortOf(process.env)}/postgres`);
const [player] = await db.select({ id: players.id }).from(players).where(eq(players.username, username));
if (player) await (until ? db.transaction((tx) => standBefore(tx, player.id, at)) : finishGuide(db, player.id));
await close();
if (!player) { console.error(`Nobody is called ${username}`); process.exit(1); }
