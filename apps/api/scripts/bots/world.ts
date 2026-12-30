import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { pino } from 'pino';
import { createApp } from '../../src/app.js';
import { loadConfig } from '../../src/config.js';
import { connect, runMigrations } from '../../src/db/client.js';
import { startLocalPostgres } from '../../src/db/local.js';
import { createLive } from '../../src/live/live.js';
import { freePort, THROWAWAY_FLAGS } from '../../test/integration/throwaway.js';

export type World = Awaited<ReturnType<typeof openWorld>>;

// A real server on a database that vanishes afterwards
export async function openWorld() {
  const parent = await mkdtemp(path.join(os.tmpdir(), 'game-bots-'));
  const postgres = await startLocalPostgres(path.join(parent, 'data'), await freePort(), THROWAWAY_FLAGS);
  const { db, close } = connect(postgres.url('postgres'));
  await runMigrations(db);
  const plenty = 1e9;
  const logger = pino({ level: 'error' });
  const live = createLive({ db, logger });
  const app = createApp({ db, config: loadConfig({ NODE_ENV: 'test' }), logger, live, limits: { auth: plenty, failedLogins: plenty, game: plenty, newcomers: plenty } });
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    db, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`,
    close: async () => {
      live.close();
      server.closeAllConnections();
      server.close();
      await close();
      await postgres.stop();
      await rm(parent, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
