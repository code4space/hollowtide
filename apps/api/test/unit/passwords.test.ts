import { describe, expect, it } from 'vitest';
import { newCode, plainCode } from '../../src/modules/auth/recovery.js';
import { findMatch, hashSecret, hashSecrets, HASH_COST, isOutdated, matchesSecret } from '../../src/modules/auth/passwords.js';

const CHEAP = { memory: 64, passes: 1 };

describe('hashing', () => {
  it('asks for what OWASP recommends', () => {
    expect(HASH_COST.memory).toBeGreaterThanOrEqual(19_456);
    expect(HASH_COST.passes).toBeGreaterThanOrEqual(2);
  });
  it('never makes the same hash twice, and knows only the right secret', async () => {
    const [one, two] = [await hashSecret('tide', CHEAP), await hashSecret('tide', CHEAP)];
    expect(one).not.toBe(two);
    expect([await matchesSecret('tide', one), await matchesSecret('Tide', one), await matchesSecret('', one)]).toEqual([true, false, false]);
  });
  it('knows a hash made elsewhere', async () => {
    // From the reference implementation of Argon2
    const known = '$argon2id$v=19$m=65536,t=2,p=1$c29tZXNhbHQ$CTFhFdXPJO1aFaMaO6Mm5c8y7cJHAph8ArZWb2GRPPc';
    expect([await matchesSecret('password', known), await matchesSecret('passwort', known)]).toEqual([true, false]);
  });
  it.each(['', 'plain', '$argon2id$broken', '$2b$04$short'])('refuses the broken hash "%s"', async (hash) => {
    expect(await matchesSecret('tide', hash)).toBe(false);
  });
  it('finds the one that fits in a set', async () => {
    const hashes = await hashSecrets(['one', 'two', 'three'], CHEAP);
    expect(await findMatch('two', hashes)).toBe(hashes[1]);
    expect(await findMatch('four', hashes)).toBeNull();
    expect(await findMatch('one', [])).toBeNull();
  });
  it('tells when a hash is too cheap for today', async () => {
    expect(isOutdated(await hashSecret('tide', CHEAP))).toBe(true);
    expect(isOutdated(await hashSecret('tide', CHEAP), CHEAP)).toBe(false);
  });
});

describe('a recovery code', () => {
  it('is long, readable and never the same', () => {
    const codes = Array.from({ length: 500 }, newCode);
    expect(new Set(codes).size).toBe(500);
    for (const code of codes) expect(code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(codes.join('')).not.toMatch(/[01OI]/);
  });
  it('is the same with or without dashes', () => expect(plainCode(' ab3d efgh-jkmn ')).toBe('AB3DEFGHJKMN'));
});
