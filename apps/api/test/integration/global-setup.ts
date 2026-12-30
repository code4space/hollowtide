import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { TestProject } from 'vitest/node';
import { connect, runMigrations } from '../../src/db/client.js';
import { startLocalPostgres } from '../../src/db/local.js';
import { freePort, THROWAWAY_FLAGS } from './throwaway.js';

declare module 'vitest' { export interface ProvidedContext { postgres: string } }

// Another Postgres can be named, like the version on the server
async function startPostgres() {
  const given = process.env.TEST_POSTGRES;
  if (given) return { base: given, stop: async () => undefined };
  const parent = await mkdtemp(path.join(os.tmpdir(), 'game-pg-'));
  const port = await freePort();
  const postgres = await startLocalPostgres(path.join(parent, 'data'), port, THROWAWAY_FLAGS);
  return {
    base: postgres.url(''),
    stop: async () => {
      await postgres.stop();
      await rm(parent, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}

export default async function setup(project: TestProject) {
  const { base, stop } = await startPostgres();
  const { db, close } = connect(`${base}postgres`);
  await db.execute('drop database if exists game_template');
  await db.execute('create database game_template');
  await close();
  const template = connect(`${base}game_template`);
  await runMigrations(template.db);
  await template.close();
  project.provide('postgres', base);
  return stop;
}
