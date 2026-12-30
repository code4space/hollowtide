import { and, eq } from 'drizzle-orm';
import type { AuditChange, Unlock, UnlockBody } from '@hollowtide/contracts/admin';
import { findIsland, getNode, type Island } from '../../content/islands.js';
import { FEATURE_NAMES, JOURNEY } from '../../content/journey.js';
import { getSleeper } from '../../content/sleepers.js';
import type { Tx } from '../../db/client.js';
import { expeditions, islandProgress, players, type IslandProgressRow, type PlayerRow } from '../../db/schema.js';
import { notFound, rejected } from '../../http/errors.js';
import { progressOn } from '../adventure/progress.js';
import { findProgress, saveProgress } from '../deep/progress.js';
import { act, changed, requireChange, type Office, type Outcome } from './act.js';
import type { Acting } from './audit.js';

type Of<K extends Unlock['kind']> = Extract<Unlock, { kind: K }>;
type Doing = { [K in Unlock['kind']]: (tx: Tx, player: PlayerRow, unlock: Of<K>) => Promise<Outcome> };

const setPlayer = (tx: Tx, { id }: PlayerRow, values: Partial<PlayerRow>) => tx.update(players).set(values).where(eq(players.id, id));
function island(id: string): Island {
  const found = findIsland(id);
  if (!found) throw notFound('That island is not on the map');
  return found;
}
const saveIsland = (tx: Tx, { playerId, islandId, ...values }: IslandProgressRow) =>
  tx.insert(islandProgress).values({ playerId, islandId, ...values }).onConflictDoUpdate({ target: [islandProgress.playerId, islandProgress.islandId], set: values });
const stateOf = ({ completed, cleared }: IslandProgressRow) => (completed ? 'finished' : cleared.length ? `${cleared.length} places` : 'untouched');
const outcome = (summary: string, change: AuditChange[], news?: string): Outcome => ({ summary, changes: requireChange(change), news });

const DOING: Doing = {
  async guide(tx, player, { step }) {
    await setPlayer(tx, player, { journeyStep: step });
    const at = step >= JOURNEY.length ? 'the end' : `"${JOURNEY[step]!.title}"`;
    return outcome(`Moved the guide to ${at}`, changed([['Step of the guide', player.journeyStep, step]]), 'The harbour office opened new places for you');
  },
  // Its fights and first rewards stay to be earned
  async island(tx, { id: playerId }, { id, to }) {
    const { name, nodes } = island(id);
    const before = await progressOn(tx, playerId, id);
    if (to === 'finished') {
      const camps = nodes.filter(({ kind }) => kind === 'camp').map((node) => node.id);
      const after = { ...before, cleared: [...new Set([...before.cleared, ...camps])], completed: true };
      await saveIsland(tx, after);
      return outcome(`Finished ${name}`, changed([[name, stateOf(before), stateOf(after)]]), `${name} lies behind you now`);
    }
    const [trip] = await tx.select({ id: expeditions.id }).from(expeditions).where(and(eq(expeditions.playerId, playerId), eq(expeditions.status, 'active'), eq(expeditions.islandId, id)));
    if (trip) throw rejected('busy', `The player is on ${name} right now`);
    await tx.delete(islandProgress).where(and(eq(islandProgress.playerId, playerId), eq(islandProgress.islandId, id)));
    return outcome(`Closed ${name} again`, changed([[name, stateOf(before), 'untouched']]));
  },
  async camp(tx, { id: playerId }, { id, camp }) {
    const { name, nodes } = island(id);
    if (!nodes.some((node) => node.id === camp && node.kind === 'camp')) throw notFound('There is no such camp');
    const before = await progressOn(tx, playerId, id);
    const reached = before.cleared.includes(camp);
    await saveIsland(tx, { ...before, cleared: [...new Set([...before.cleared, camp])] });
    const place = getNode(id, camp).name;
    return outcome(`Opened the camp ${place} on ${name}`, changed([[place, reached ? 'open' : 'closed', 'open']]), `You can start from ${place} on ${name} now`);
  },
  async sleeper(tx, { id: playerId }, { id, depth }) {
    const { species: name } = getSleeper(id);
    const before = await findProgress(tx, playerId, id);
    await saveProgress(tx, playerId, { ...before, depth });
    return outcome(`Set ${name} to depth ${depth}`, changed([[`${name}, depth`, before.depth, depth]]));
  },
  async spire(tx, player, { floor }) {
    await setPlayer(tx, player, { towerBest: floor });
    return outcome(`Set the best floor of the Spire to ${floor}`, changed([['Best floor of the Spire', player.towerBest, floor]]));
  },
  async mill(tx, player, { level }) {
    await setPlayer(tx, player, { millLevel: level });
    return outcome(`Set the Tide Mill to level ${level}`, changed([['Level of the Tide Mill', player.millLevel, level]]));
  },
  async feature(tx, player, { id, open }) {
    const granted = player.granted.includes(id);
    await setPlayer(tx, player, { granted: open ? [...new Set([...player.granted, id])] : player.granted.filter((each) => each !== id) });
    const name = FEATURE_NAMES[id];
    return outcome(`${open ? 'Opened' : 'Took back'} ${name}`, changed([[name, granted ? 'opened by the office' : 'as the game decides', open ? 'opened by the office' : 'as the game decides']]), open ? `${name} is open to you` : undefined);
  },
};

export const unlock = (office: Office, admin: Acting, playerId: string, body: UnlockBody) => act(office, admin, playerId, body, 'unlock', (tx, player) =>
  (DOING[body.unlock.kind] as (tx: Tx, player: PlayerRow, unlock: Unlock) => Promise<Outcome>)(tx, player, body.unlock));
