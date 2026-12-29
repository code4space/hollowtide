import { and, eq } from 'drizzle-orm';
import type { CaptainSheet, CommandId } from '@hollowtide/contracts';
import { COMMAND_IDS, COMMAND_SLOTS, COMMANDS, FIRST_COMMANDS, RESOLVE } from '../../content/captain.js';
import { explain } from '../../content/facts.js';
import { findIsland } from '../../content/islands.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { islandProgress, players } from '../../db/schema.js';
import { rejected } from '../../http/errors.js';
import { hasFeature } from '../guide/progress.js';

export async function knownCommands(db: Db | Tx, playerId: string): Promise<CommandId[]> {
  const done = await db.select({ id: islandProgress.islandId }).from(islandProgress).where(and(eq(islandProgress.playerId, playerId), eq(islandProgress.completed, true)));
  return COMMAND_IDS.filter((id) => {
    const { taughtBy } = COMMANDS[id];
    return !taughtBy || done.some((island) => island.id === taughtBy);
  });
}
export async function chosenCommands(db: Db | Tx, playerId: string): Promise<CommandId[]> {
  const [player] = await db.select({ commands: players.commands }).from(players).where(eq(players.id, playerId));
  const known = await knownCommands(db, playerId);
  const chosen = player!.commands.filter((id) => known.includes(id));
  return chosen.length ? chosen : FIRST_COMMANDS;
}

// Nobody gives orders before the captain has a voice
export const ordersOf = async (db: Db | Tx, playerId: string): Promise<CommandId[] | null> => (await hasFeature(db, playerId, 'captain') ? chosenCommands(db, playerId) : null);
export async function captainSheet(db: Db | Tx, playerId: string): Promise<CaptainSheet> {
  const [known, chosen] = [await knownCommands(db, playerId), await chosenCommands(db, playerId)];
  return {
    slots: COMMAND_SLOTS, resolve: { start: RESOLVE.start, most: RESOLVE.most },
    commands: COMMAND_IDS.map((id) => {
      const { name, description, cost, rest, once = false, effects, taughtBy } = COMMANDS[id];
      return { id, name, description, cost, rest, once, facts: explain(effects), known: known.includes(id), chosen: chosen.includes(id), learnedFrom: taughtBy ? findIsland(taughtBy)!.name : null };
    }),
  };
}
export const saveCommands = (db: Db, playerId: string, ids: CommandId[]) => withPlayer(db, playerId, async (tx) => {
  if (new Set(ids).size !== ids.length) throw rejected('command_twice', 'Choose each command once');
  const known = await knownCommands(tx, playerId);
  const unknown = ids.find((id) => !known.includes(id));
  if (unknown) throw rejected('command_unknown', `Finish ${findIsland(COMMANDS[unknown].taughtBy!)!.name} to learn ${COMMANDS[unknown].name}`);
  await tx.update(players).set({ commands: ids }).where(eq(players.id, playerId));
  return captainSheet(tx, playerId);
});
