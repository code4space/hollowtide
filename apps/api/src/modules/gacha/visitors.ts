import { and, count as countRows, desc, eq, isNull } from 'drizzle-orm';
import type { VisitorsPage, VisitorView } from '@hollowtide/contracts';
import { TIERS } from '../../content/capture.js';
import { getSpecies, speciesView } from '../../content/species.js';
import type { Db } from '../../db/client.js';
import { encounters, type EncounterRow } from '../../db/schema.js';

const PAGE_SIZE = 30;
const FATES: Record<EncounterRow['status'], VisitorView['fate']> = { open: 'here', waiting: 'here', caught: 'joined', skipped: 'left', escaped: 'escaped' };

// Everybody who ever stepped out of a hollow. Shadows have not yet
export async function visitorsPage(db: Db, playerId: string, wanted: number): Promise<VisitorsPage> {
  const met = and(eq(encounters.playerId, playerId), isNull(encounters.shadows));
  const kinds = await db.select({ speciesId: encounters.speciesId, status: encounters.status, rows: countRows() }).from(encounters)
    .where(met).groupBy(encounters.speciesId, encounters.status);
  const total = kinds.reduce((sum, { rows }) => sum + rows, 0);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(wanted, pageCount);
  const rows = await db.select().from(encounters).where(met)
    .orderBy(desc(encounters.createdAt), desc(encounters.id)).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE);
  const sum = (own: typeof kinds) => own.reduce((all, { rows: some }) => all + some, 0);
  return {
    visitors: rows.map(({ id, speciesId, status, failedThrows, createdAt }) =>
      ({ id, species: speciesView(getSpecies(speciesId)), fate: FATES[status], refusals: failedThrows, cameAt: createdAt.toISOString() })),
    tally: TIERS.map((tier) => {
      const own = kinds.filter(({ speciesId }) => getSpecies(speciesId).tier === tier);
      return { tier, met: sum(own), joined: sum(own.filter(({ status }) => status === 'caught')) };
    }),
    total, page, pageCount,
  };
}
