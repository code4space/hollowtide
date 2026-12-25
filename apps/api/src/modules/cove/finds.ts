import type { AffinityRank, FindView } from '@hollowtide/contracts';
import { FINDS, type Find } from '../../content/finds.js';
import { findGoal } from '../../content/goals.js';
import type { Tx } from '../../db/client.js';
import { count, findKey } from '../journal/counters.js';
import { inPeriod, loadSnapshot, type Snapshot } from '../journal/snapshot.js';

type Here = { island: string; node: string } | { spot: string };
const isHere = ({ at }: Find, here: Here) => ('spot' in at ? 'spot' in here && at.spot === here.spot : 'node' in here && at.island === here.island && at.node === here.node);

// On the board, and not handed in yet
function isWanted({ mission }: Find, { claimed }: Snapshot): boolean {
  const { needs } = findGoal(mission)!;
  return !claimed.has(inPeriod(mission, '')) && (!needs || claimed.has(inPeriod(needs, '')));
}
export const findView = ({ id, name, text }: Find): FindView => ({ id, name, text });

export async function discover(tx: Tx, playerId: string, here: Here, closest: AffinityRank = 0): Promise<FindView | null> {
  const candidates = FINDS.filter((find) => isHere(find, here));
  if (!candidates.length) return null;
  const snapshot = await loadSnapshot(tx, playerId);
  const find = candidates.find((candidate) => !snapshot.facts.found(candidate.id) && isWanted(candidate, snapshot));
  if (!find) return null;
  if (find.company && closest < find.company.rank) return { id: find.id, name: find.name, text: find.company.text };
  await count(tx, playerId, { [findKey(find.id)]: 1 });
  return findView(find);
}
