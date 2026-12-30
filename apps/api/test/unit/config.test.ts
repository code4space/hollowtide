import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.js';

const complete = { JWT_SECRET: 'x'.repeat(40), DATABASE_URL: 'postgres://db', TRUST_PROXY_HOPS: '2' };

describe('configuration', () => {
  it('refuses to start when the environment is not declared', () => {
    expect(() => loadConfig({})).toThrow(/JWT_SECRET.*DATABASE_URL.*TRUST_PROXY_HOPS/);
  });
  it.each(Object.keys(complete))('needs %s in production', (key) => {
    expect(() => loadConfig({ ...complete, [key]: undefined })).toThrow(key);
  });
  it('does not read an empty proxy count as zero', () => {
    expect(() => loadConfig({ ...complete, TRUST_PROXY_HOPS: '' })).toThrow('TRUST_PROXY_HOPS');
  });
  it('rejects the example secret', () => {
    expect(() => loadConfig({ ...complete, JWT_SECRET: 'change-me-to-a-long-random-value-0123456789' })).toThrow('JWT_SECRET');
  });
  it('listens only behind its proxy, unless told otherwise', () => {
    expect(loadConfig(complete).host).toBe('127.0.0.1');
    expect(loadConfig({ ...complete, HOST: '0.0.0.0' }).host).toBe('0.0.0.0');
    expect(loadConfig({ NODE_ENV: 'development' }).host).toBeUndefined();
  });
  it('treats an undeclared environment as production', () => {
    expect(loadConfig(complete)).toMatchObject({ production: true, proxyHops: 2 });
  });
});
