import { existsSync } from 'node:fs';
import path from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';

export async function startLocalPostgres(directory: string, port: number, postgresFlags: string[] = []) {
  const databaseDir = path.resolve(directory);
  const server = new EmbeddedPostgres({
    databaseDir, port, persistent: true, postgresFlags, user: 'postgres', password: 'local', initdbFlags: ['--encoding=UTF8', '--locale=C'],
    onLog: () => {}, onError: () => {},
  });
  if (!existsSync(path.join(databaseDir, 'PG_VERSION'))) await server.initialise();
  await server.start();
  return { url: (database: string) => `postgres://postgres:local@127.0.0.1:${port}/${database}`, server, stop: () => server.stop() };
}
