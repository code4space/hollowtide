import { DrizzleQueryError } from 'drizzle-orm';
import type { NextFunction, Request, Response } from 'express';
import { pino } from 'pino';
import { expect, it } from 'vitest';
import { handleErrors } from '../../src/http/middleware.js';

it('hides query values from the player and from the log', () => {
  const lines: string[] = [];
  let reply = '';
  const response = { status: () => response, json: (body: unknown) => { reply = JSON.stringify(body); } } as unknown as Response;
  const failure = new DrizzleQueryError('insert into players', ['secret-hash'], new Error('connection lost'));
  handleErrors(pino({}, { write: (line: string) => void lines.push(line) }))(failure, {} as Request, response, (() => {}) as NextFunction);
  expect(lines.join('')).toContain('connection lost');
  expect(lines.join('') + reply).not.toContain('secret-hash');
});
