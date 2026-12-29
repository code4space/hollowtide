import { and, eq, sql } from 'drizzle-orm';
import { KEEPSAKES, KEEPSAKE_IDS } from '../content/economy.js';
import { BOOK_IDS, BOOKS } from '../content/books.js';
import { FOODS, GIFTS, TREAT_IDS } from '../content/treats.js';
import type { Balances, Resource } from '@hollowtide/contracts';
import type { Db, Tx } from '../db/client.js';
import { balances, ledger } from '../db/schema.js';
import { conflict, rejected } from '../http/errors.js';

export const RESOURCES: Resource[] = ['draw', 'reed', 'shell', 'pearl', 'moon', 'dust', 'shard', 'amber', ...KEEPSAKE_IDS, ...TREAT_IDS, ...BOOK_IDS];
export const LABELS: Record<Resource, string> = {
  draw: 'draws', reed: 'Reed Charms', shell: 'Shell Charms', pearl: 'Pearl Charms', moon: 'Moon Charms', dust: 'dust', shard: 'shards', amber: 'Deep Amber',
  bell: KEEPSAKES.bell.many, wick: KEEPSAKES.wick.many, glass: KEEPSAKES.glass.many, feather: KEEPSAKES.feather.many, drop: KEEPSAKES.drop.many,
  plum: FOODS.plum.many, kelp: FOODS.kelp.many, nut: FOODS.nut.many, root: FOODS.root.many, mint: FOODS.mint.many,
  ribbon: GIFTS.ribbon.many, marble: GIFTS.marble.many, whistle: GIFTS.whistle.many, pebble: GIFTS.pebble.many, posy: GIFTS.posy.many,
  notes: BOOKS.notes.many, log: BOOKS.log.many, memoir: BOOKS.memoir.many,
};
export type Amounts = Partial<Record<Resource, number>>;

// The only place that changes a balance
export async function post(tx: Tx, playerId: string, amounts: Amounts, source: string, key: string): Promise<boolean> {
  const entries = (Object.entries(amounts) as [Resource, number][]).filter(([, delta]) => delta !== 0);
  if (!entries.length) return true;
  const inserted = await tx.insert(ledger).values(entries.map(([resource, delta]) => ({ playerId, resource, delta, source, key }))).onConflictDoNothing().returning({ id: ledger.id });
  if (!inserted.length) return false;
  if (inserted.length !== entries.length) throw new Error(`Ledger key ${key} was partly applied`);
  for (const [resource, delta] of entries) {
    if (delta > 0) {
      await tx.insert(balances).values({ playerId, resource, amount: delta })
        .onConflictDoUpdate({ target: [balances.playerId, balances.resource], set: { amount: sql`${balances.amount} + ${delta}` } });
      continue;
    }
    const spent = await tx.update(balances).set({ amount: sql`${balances.amount} + ${delta}` })
      .where(and(eq(balances.playerId, playerId), eq(balances.resource, resource), sql`${balances.amount} >= ${-delta}`)).returning();
    if (!spent.length) throw rejected('not_enough', `You do not have enough ${LABELS[resource]}`);
  }
  return true;
}
export const grantReward = post;
export async function spend(tx: Tx, playerId: string, resource: Resource, amount: number, source: string, key: string) {
  await spendAll(tx, playerId, { [resource]: -amount }, source, key);
}

// Amounts are negative
export async function spendAll(tx: Tx, playerId: string, amounts: Amounts, source: string, key: string) {
  if (!(await post(tx, playerId, amounts, source, key))) throw conflict('already_done', 'That was already done');
}
export function combined(a: Amounts, b: Amounts): Amounts {
  const total = { ...a };
  for (const [resource, amount] of Object.entries(b) as [Resource, number][]) total[resource] = (total[resource] ?? 0) + amount;
  return total;
}

export async function readBalances(db: Db | Tx, playerId: string): Promise<Balances> {
  const rows = await db.select().from(balances).where(eq(balances.playerId, playerId));
  const amounts = new Map(rows.map((row) => [row.resource, row.amount]));
  return Object.fromEntries(RESOURCES.map((resource) => [resource, amounts.get(resource) ?? 0])) as Balances;
}
