import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { Book, ReadBody, ReadResult } from '@hollowtide/contracts';
import { BOOKS } from '../../content/books.js';
import { learningOf } from '../../content/mastery.js';
import { getSpecies } from '../../content/species.js';
import { READ_LINES } from '../../content/tales/mill.js';
import { withPlayer, type Db } from '../../db/client.js';
import { creatures } from '../../db/schema.js';
import { readBalances, spend } from '../../economy/ledger.js';
import { rejected } from '../../http/errors.js';
import type { Random } from '../gacha/odds.js';
import { loadAway, requireHome } from '../mill/away.js';
import { familyOf } from './evolution.js';
import { crewOf, learnUpTo, roomFor, teacherOf } from './learning.js';
import { loadMarks } from './mastery.js';
import { ownedCreature, viewOf } from './service.js';

// Whole books only. The smallest may run a little over
export function copiesThatHelp(book: Book, count: number, room: number, worth: number): number {
  const fitting = room / worth;
  return Math.min(count, book === 'notes' ? Math.ceil(fitting) : Math.floor(fitting));
}

export const readTo = (db: Db, random: Random, playerId: string, id: string, { book, count }: ReadBody): Promise<ReadResult> => withPlayer(db, playerId, async (tx) => {
  const row = await ownedCreature(tx, playerId, id);
  await requireHome(tx, playerId, [row]);
  const { name } = getSpecies(row.speciesId);
  const ceiling = teacherOf(await crewOf(tx, playerId), await loadAway(tx, playerId), id)?.level ?? 0;
  const room = roomFor(row, ceiling);
  if (!room) throw rejected('knows_it_all', `${name} knows as much as anybody here could read to it. The rest is learned outside`);
  const worth = BOOKS[book].exp * learningOf((await loadMarks(tx, playerId))(familyOf(row)));
  const used = copiesThatHelp(book, count, room, worth);
  if (!used) throw rejected('book_too_long', `${name} would nod off long before the end. Something shorter would do`);
  await spend(tx, playerId, book, used, 'book', `book:${randomUUID()}`);
  const { level, exp, gained } = learnUpTo(row, ceiling, worth * used);
  const [saved] = await tx.update(creatures).set({ level, exp }).where(eq(creatures.id, id)).returning();
  return {
    creature: await viewOf(tx, saved!), levelBefore: row.level, expGained: gained, used, balances: await readBalances(tx, playerId),
    text: READ_LINES[Math.floor(random() * READ_LINES.length)]!,
  };
});
