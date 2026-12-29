import { eq } from 'drizzle-orm';
import { FRIENDLY, RANKS } from '../../src/content/affinity.js';
import { pathsOf } from '../../src/content/evolutions.js';
import { ISLANDS } from '../../src/content/islands.js';
import type { Memories } from '../../src/content/memories.js';
import { speciesNamed, youngest } from '../../src/content/species.js';
import type { Tx } from '../../src/db/client.js';
import { creatures, islandProgress, players, type CreatureRow } from '../../src/db/schema.js';
import { grantReward, type Amounts } from '../../src/economy/ledger.js';
import { LEVELS_PER_STAR } from '../../src/engine/stats.js';
import { count, kinKey, seenKey } from '../../src/modules/journal/counters.js';
import { gainEchoes } from '../../src/modules/roster/mastery.js';

type Traces = Partial<Pick<CreatureRow, 'affinity' | 'care' | 'trials' | 'origin' | 'roleSkillRank' | 'elementSkillRank'>>;
// Great ones trust you, before or after the trial
export interface Friend extends Traces { name: string; level: number; star?: number; rank?: number; memories?: Memories; great?: 'passed' | 'waiting' }
export interface Scene { username: string; shows: string; build: (tx: Tx, playerId: string) => Promise<void> }

const GREAT_ECHOES = 6;
function trusting(name: string, great: Friend['great']): Traces {
  if (!great) return {};
  const tries = pathsOf(speciesNamed(name).id).map(({ to }) => [to.id, { tries: 1, passed: true }]);
  return { affinity: RANKS[FRIENDLY]!.at, care: { echoed: FRIENDLY }, trials: great === 'passed' ? Object.fromEntries(tries) : {} };
}
// The first three become the team
export async function befriend(tx: Tx, playerId: string, friends: Friend[]) {
  const rows = await tx.insert(creatures).values(friends.map(({ name, level, star = Math.ceil(level / LEVELS_PER_STAR), rank = 1, memories = {}, great, ...traces }) =>
    ({ playerId, speciesId: speciesNamed(name).id, level, star, temperament: 'even' as const, signatureSkillRank: rank, memories, ...trusting(name, great), ...traces }))).returning();
  for (const { name } of friends.filter(({ great }) => great)) await gainEchoes(tx, playerId, youngest(speciesNamed(name)).id, GREAT_ECHOES);
  await count(tx, playerId, Object.fromEntries(rows.flatMap(({ speciesId }) => [[kinKey(speciesId), 1], [seenKey(speciesId), 1]])));
  await tx.update(players).set({ starterTaken: true, loadout: rows.slice(0, 3).map(({ id }) => id) }).where(eq(players.id, playerId));
}
export const fund = (tx: Tx, playerId: string, amounts: Amounts) => grantReward(tx, playerId, amounts, 'seed', 'seed');
export const finish = (tx: Tx, playerId: string, islands: number) => tx.insert(islandProgress).values(ISLANDS.slice(0, islands).map(({ id, nodes }) =>
  ({ playerId, islandId: id, cleared: nodes.map((node) => node.id), revealed: nodes.filter(({ hidden }) => hidden).map((node) => node.id), completed: true })));
