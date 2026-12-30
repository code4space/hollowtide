import { createServer } from 'node:http';
import { pino } from 'pino';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { connect, runMigrations } from './db/client.js';
import { localPortOf } from './db/port.js';
import { tidyHourly } from './db/tidy.js';
import { createLive } from './live/live.js';

try { process.loadEnvFile(); } catch { /* .env is optional */ }
const config = loadConfig();
const logger = pino({ level: config.production ? 'info' : 'warn' });

async function localDatabase() {
  const { startLocalPostgres } = await import('./db/local.js');
  const local = await startLocalPostgres('.data/postgres', localPortOf(process.env));
  return { url: local.url('postgres'), stop: local.stop };
}

const local = config.databaseUrl ? null : await localDatabase();
const { db, close } = connect(config.databaseUrl ?? local!.url, (err) => logger.error({ err }, 'Database connection dropped'));
await runMigrations(db);
const stopTidying = tidyHourly(db, (err) => logger.error({ err }, 'Old rows could not be cleared'));

const live = createLive({ db, logger });
await live.room.resume();

// Browser tests share one address
const limits = config.production ? undefined : { auth: 600, failedLogins: 10, game: 3000, newcomers: 5000, changes: 100 };
const server = createServer(createApp({ db, config, logger, live, limits }));
server.listen({ port: config.port, host: config.host }, () => console.log(`Game server ready on http://localhost:${config.port}`));

let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  stopTidying();
  live.close();
  server.close();
  await close();
  await local?.stop();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
