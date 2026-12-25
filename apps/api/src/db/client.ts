import { fileURLToPath } from 'node:url';
import { eq } from 'drizzle-orm';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { unauthorized } from '../http/errors.js';
import * as schema from './schema.js';

export type Db = NodePgDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

export function connect(url: string, onIdleError: (error: Error) => void = console.error) {
  const pool = new Pool({ connectionString: url, max: 10 });
  // Unhandled, this would crash the process
  pool.on('error', onIdleError);
  return { db: drizzle(pool, { schema }) as Db, close: () => pool.end() };
}
export const runMigrations = (db: Db) => migrate(db, { migrationsFolder: fileURLToPath(new URL('../../migrations', import.meta.url)) });

// Row lock serialises each player's writes
export function withPlayer<T>(db: Db, playerId: string, work: (tx: Tx, player: schema.PlayerRow) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    const [player] = await tx.select().from(schema.players).where(eq(schema.players.id, playerId)).for('update');
    if (!player) throw unauthorized();
    return work(tx, player);
  });
}
