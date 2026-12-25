import { keepsakeOf } from '../../content/economy.js';
import type { IslandNode } from '../../content/islands.js';
import type { Tx } from '../../db/client.js';
import { grantReward, type Amounts } from '../../economy/ledger.js';
import { dayOf } from '../journal/calendar.js';
import { count } from '../journal/counters.js';

export function firstKeepsake(islandId: string, { kind, hidden }: IslandNode): Amounts {
  const keepsake = keepsakeOf(islandId);
  return keepsake && (kind === 'warden' || hidden) ? { [keepsake]: 1 } : {};
}

// Wardens give one more each day, hidden places only once
export async function giveKeepsake(tx: Tx, playerId: string, islandId: string, node: IslandNode, first: boolean): Promise<Amounts> {
  const isWarden = node.kind === 'warden';
  const amounts = firstKeepsake(islandId, node);
  if (!Object.keys(amounts).length || (!first && !isWarden)) return {};
  const occasion = isWarden ? (first ? 'first' : dayOf().id) : 'hidden';
  if (!(await grantReward(tx, playerId, amounts, 'keepsake', `keepsake:${islandId}:${occasion}`))) return {};
  await count(tx, playerId, { keepsakesFound: 1 });
  return amounts;
}
