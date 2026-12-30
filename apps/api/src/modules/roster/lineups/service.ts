import { and, eq, isNull } from 'drizzle-orm';
import type { z } from 'zod';
import type { DryRunView, LineupsView } from '@hollowtide/contracts';
import type { dryRunSchema, lineupsQuerySchema } from '../../../contracts/schemas.js';
import type { Db } from '../../../db/client.js';
import { creatures, expeditions } from '../../../db/schema.js';
import { knownCommands, ordersOf } from '../../captain/service.js';
import { currentRun } from '../../tower/run.js';
import { loadDeeds } from '../evolution.js';
import { battleSetup } from '../creature.js';
import { scouted } from '../scout.js';
import { ownedTeam } from '../service.js';
import { withPerks } from '../stars.js';
import { rehearse } from './dry-run.js';
import { LINEUP_SLOTS, readSaved } from './saved.js';
import { lineupsFor } from './view.js';

// On an island or in the Spire, where nobody can be called away
async function loadTravellers(db: Db, playerId: string): Promise<string[]> {
  const journeys = await db.select({ team: expeditions.team }).from(expeditions).where(and(eq(expeditions.playerId, playerId), eq(expeditions.status, 'active')));
  const climb = await currentRun(db, playerId);
  return [...journeys, ...(climb ? [climb] : [])].flatMap(({ team }) => team.map(({ creatureId }) => creatureId));
}

export async function readLineups(db: Db, playerId: string, { foes, rule, level }: z.output<typeof lineupsQuerySchema>): Promise<LineupsView> {
  const rows = await db.select().from(creatures).where(and(eq(creatures.playerId, playerId), isNull(creatures.exiledAt)));
  const [deeds, commands, travellers] = [await loadDeeds(db, playerId), await knownCommands(db, playerId), await loadTravellers(db, playerId)];
  const roster = rows.map((row) => scouted(row, rule));
  const isBusy = (id: string) => deeds.away.has(id) || travellers.includes(id);
  const isEven = rule === 'even';
  return {
    ...lineupsFor({ roster, free: roster.filter(({ id }) => !isBusy(id)), foes, level: isEven ? undefined : level, deeds, commands, isEven }),
    saved: await readSaved(db, playerId), slots: LINEUP_SLOTS,
  };
}

export async function dryRun(db: Db, playerId: string, { creatureIds, foes = [], level }: z.output<typeof dryRunSchema>): Promise<DryRunView> {
  const team = await withPerks(db, playerId, (await ownedTeam(db, playerId, creatureIds)).map(battleSetup));
  return rehearse({ team, foes, level, commands: await ordersOf(db, playerId) });
}
