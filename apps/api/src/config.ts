import { z } from 'zod';
import { HASH_COST } from './modules/auth/passwords.js';

// An empty line in the file counts as no line
const maybe = <T extends z.ZodType>(schema: T) => z.preprocess((value) => (value === '' ? undefined : value), schema);
const envSchema = z.object({
  NODE_ENV: maybe(z.enum(['development', 'test', 'production']).default('production')),
  PORT: maybe(z.coerce.number().int().default(3101)),
  HOST: maybe(z.string().optional()),
  DATABASE_URL: maybe(z.string().optional()),
  JWT_SECRET: maybe(z.string().min(32).optional()),
  TRUST_PROXY_HOPS: maybe(z.coerce.number().int().min(0).max(5).optional()),
}).superRefine((env, context) => {
  if (env.NODE_ENV !== 'production') return;
  if (!env.JWT_SECRET || env.JWT_SECRET.startsWith('change-me')) context.addIssue({ code: 'custom', message: 'JWT_SECRET must be set to a private value' });
  if (!env.DATABASE_URL) context.addIssue({ code: 'custom', message: 'DATABASE_URL is required' });
  if (env.TRUST_PROXY_HOPS === undefined) context.addIssue({ code: 'custom', message: 'TRUST_PROXY_HOPS must match the number of proxies in front' });
});

export type Config = ReturnType<typeof loadConfig>;
export function loadConfig(env: NodeJS.ProcessEnv = process.env) {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) throw new Error(`Invalid configuration: ${parsed.error.issues.map((issue) => issue.message).join('; ')}`);
  const { NODE_ENV, HOST, PORT, DATABASE_URL, JWT_SECRET, TRUST_PROXY_HOPS } = parsed.data;
  return {
    production: NODE_ENV === 'production', test: NODE_ENV === 'test', port: PORT, databaseUrl: DATABASE_URL,
    // Behind a proxy, whoever goes round it could forge an address
    host: HOST ?? (NODE_ENV === 'production' ? '127.0.0.1' : undefined),
    jwtSecret: JWT_SECRET ?? 'development-only-secret-not-for-production', proxyHops: TRUST_PROXY_HOPS ?? 0,
    // Tests sign up thousands of players
    hashCost: NODE_ENV === 'test' ? { memory: 64, passes: 1 } : HASH_COST,
  };
}
