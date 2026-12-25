import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { TestProject } from 'vitest/node';
import { connect, runMigrations } from '../../src/db/client.js';
import { startLocalPostgres } from '../../src/db/local.js';
import { freePort, THROWAWAY_FLAGS } from './throwaway.js';

declare module 'vitest' { export interface ProvidedContext { postgresPort: number } }

export default async function setup(project: TestProject) {
  const parent = await mkdtemp(path.join(os.tmpdir(), 'game-pg-'));
  const port = await freePort();
  const postgres = await startLocalPostgres(path.join(parent, 'data'), port, THROWAWAY_FLAGS);
  const { db, close } = connect(postgres.url('postgres'));
  await db.execute('create database game_template');
  await close();
  const template = connect(postgres.url('game_template'));
  await runMigrations(template.db);
  await template.close();
  project.provide('postgresPort', port);
  return async () => {
    await postgres.stop();
    await rm(parent, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
}
