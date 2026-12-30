import { setTimeout as pause } from 'node:timers/promises';
import { sql } from 'drizzle-orm';
import type { Tx } from '../../src/db/client.js';
import type { Game } from './harness.js';

// Lets requests queue up at a lock, does something first, then lets them through
export function beforeTheyGetIn<T>(game: Game, lock: (tx: Tx) => Promise<unknown>, requests: (() => PromiseLike<T>)[], first: (tx: Tx) => Promise<unknown> = async () => undefined): Promise<T[]> {
  let sent: Promise<T>[] = [];
  return game.db.transaction(async (tx) => {
    await lock(tx);
    sent = requests.map((send) => Promise.resolve(send()));
    for (let i = 0; i < 200; i++) {
      const { rows } = await game.db.execute<{ waiting: number }>(sql`select count(*)::int as waiting from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'`);
      if (rows[0]!.waiting >= requests.length) return void await first(tx);
      await pause(10);
    }
    throw new Error('The requests never reached the lock');
  }).then(() => Promise.all(sent));
}
