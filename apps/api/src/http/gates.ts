import type { RequestHandler } from 'express';
import type { Feature } from '@hollowtide/contracts';
import type { Db } from '../db/client.js';
import { requireFeature } from '../modules/guide/progress.js';
import { notFound } from './errors.js';
import { playerIdOf } from './middleware.js';

type Gate = Feature | 'open';
// First match wins, and gates.test.ts asks a line of every route
export const GATES: [method: string, path: RegExp, gate: Gate][] = [
  ['*', /^\/player(\/|$)/, 'open'],
  ['*', /^\/guide(\/|$)/, 'open'],
  ['*', /^\/account(\/|$)/, 'open'],
  ['GET', /^\/live$/, 'open'],
  ['*', /^\/starter$/, 'starter'],
  ['*', /^\/cove(\/|$)/, 'cove'],
  ['POST', /^\/gacha\/call$/, 'calling'],
  ['*', /^\/gacha(\/|$)/, 'encounter'],
  ['*', /^\/captain$/, 'captain'],
  // Each lesson has a gate of its own as well
  ['*', /^\/practice(\/|$)/, 'harbour'],

  ['POST', /^\/roster\/[^/]+\/errand$/, 'bonds'],
  ['*', /^\/roster\/[^/]+\/(bond|care|look|scenes)$/, 'care'],
  ['POST', /^\/roster\/[^/]+\/(evolve|trial)$/, 'evolution'],
  ['POST', /^\/roster\/[^/]+\/(star|skill|read)$/, 'collection'],
  ['*', /^\/roster\/(dry-run|saved-lineups\/[^/]+)$/, 'care'],
  // Teams are chosen before the collection opens
  ['GET', /^\/roster(\/|$)/, 'care'],

  ['POST', /^\/battles$/, 'arena'],
  // Fights begun elsewhere have passed their own gate
  ['*', /^\/battles\//, 'open'],
  ['*', /^\/adventure(\/|$)/, 'adventure'],
  ['*', /^\/journal(\/|$)/, 'journal'],
  ['*', /^\/almanac(\/|$)/, 'almanac'],
  ['*', /^\/mill(\/|$)/, 'mill'],
  ['*', /^\/tower(\/|$)/, 'tower'],
  ['*', /^\/deep(\/|$)/, 'deep'],
  ['*', /^\/duels(\/|$)/, 'duels'],
  ['*', /^\/friends(\/|$)/, 'duels'],
];
// Express ignores case and a last slash, so this does too
const plain = (path: string) => path.toLowerCase().replace(/\/+$/, '');
export const gateOf = (method: string, path: string): Gate | null => GATES.find(([verb, pattern]) => (verb === '*' || verb === method) && pattern.test(plain(path)))?.[2] ?? null;

export const guideGate = (db: Db): RequestHandler => async (request, _response, next) => {
  const gate = gateOf(request.method, request.path);
  // A route without a gate is no route
  if (!gate) throw notFound('Nothing here');
  if (gate !== 'open') await requireFeature(db, playerIdOf(request), gate);
  next();
};
