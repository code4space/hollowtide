import { rateLimit, type Options } from 'express-rate-limit';
import type { RequestHandler } from 'express';
import { AppError } from './errors.js';

// True for the first few in every window
export function allowance(most: number, windowMs: number) {
  let [since, used] = [0, 0];
  return () => {
    if (Date.now() - since > windowMs) [since, used] = [Date.now(), 0];
    return used++ < most;
  };
}

export type Limiter = (max: number, options?: Partial<Options>) => RequestHandler;
export const limiter: Limiter = (max, options = {}) => rateLimit({
  windowMs: 60_000, limit: max, standardHeaders: true, legacyHeaders: false, ...options,
  handler: (_request, _response, next) => next(new AppError(429, 'too_many_requests', 'Slow down for a moment, then try again')),
});
