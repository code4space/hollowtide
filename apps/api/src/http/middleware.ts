import { DrizzleQueryError } from 'drizzle-orm';
import type { ErrorRequestHandler, Request, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import type { Logger } from 'pino';
import type { z } from 'zod';
import type { Db } from '../db/client.js';
import { IllegalAction } from '../engine/types.js';
import { requireStanding, type Caller } from '../modules/auth/access.js';
import { AppError, unauthorized } from './errors.js';

export function parse<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fields = Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.') || 'body', issue.message]));
  throw new AppError(400, 'invalid_input', 'Some fields need attention', fields);
}

export const signAccess = (playerId: string, epoch: number, secret: string) => jwt.sign({ epoch }, secret, { subject: playerId, expiresIn: '15m', algorithm: 'HS256' });

const identities = new WeakMap<Request, Caller & { endsAt: number }>();
function identityOf(request: Request) {
  const identity = identities.get(request);
  if (!identity) throw unauthorized();
  return identity;
}
export const callerOf = (request: Request): Caller => identityOf(request);
export const playerIdOf = (request: Request) => identityOf(request).id;
export const tokenEndsAt = (request: Request) => identityOf(request).endsAt;
function readToken(token: string, secret: string) {
  try {
    const { sub, exp = 0, epoch = 0 } = jwt.verify(token, secret, { algorithms: ['HS256'] }) as Claims;
    if (sub) return { id: sub, endsAt: exp * 1000, epoch };
  } catch { /* Told the same as no token */ }
  throw unauthorized();
}
interface Claims extends jwt.JwtPayload { epoch?: number }
export const requirePlayer = (secret: string, db: Db): RequestHandler => async (request, _response, next) => {
  const token = /^Bearer (.+)$/.exec(request.headers.authorization ?? '')?.[1];
  if (!token) throw unauthorized();
  const identity = readToken(token, secret);
  await requireStanding(db, identity);
  identities.set(request, identity);
  next();
};

export const handleErrors = (logger: Logger): ErrorRequestHandler => (error, _request, response, _next) => {
  if (error instanceof IllegalAction) error = new AppError(422, 'illegal_action', error.message);
  if (error?.type === 'entity.parse.failed') error = new AppError(400, 'invalid_json', 'The request body is not valid JSON');
  if (error?.type === 'entity.too.large') error = new AppError(413, 'too_large', 'The request is too large');
  if (error?.expose && error.status >= 400 && error.status < 500) error = new AppError(error.status, 'bad_request', 'The request could not be read');
  if (!(error instanceof AppError)) {
    // Query errors carry hashes in their message
    logger.error({ err: error instanceof DrizzleQueryError ? error.cause : error }, 'Unhandled request error');
    error = new AppError(500, 'server_error', 'Something went wrong on our side');
  }
  const { status, code, message, fields } = error as AppError;
  response.status(status).json({ error: { code, message, ...(fields ? { fields } : {}) } });
};
