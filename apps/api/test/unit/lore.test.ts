import { describe, expect, it } from 'vitest';
import { PEOPLE } from '../../src/content/cast.js';
import { SLEEPERS } from '../../src/content/sleepers.js';
import { LORE, loreOf } from '../../src/content/lore.js';
import { ROSTER } from '../../src/content/roster.js';

// Parts of a Sleeper have no page
const BOOK = ROSTER.filter(({ source }) => source !== 'part');

const words = (text: string) => text.trim().split(/\s+/).length;
const linesOf = ({ secrets, note, ...texts }: ReturnType<typeof loreOf>) => [...Object.values(texts), ...secrets.flatMap(({ hint, text }) => [hint, text]), note.text];

describe('the lore', () => {
  it('is written for everybody with a page, and for nobody else', () => {
    expect(BOOK).toHaveLength(116 + 2 * SLEEPERS.length);
    expect(Object.keys(LORE).sort()).toEqual(BOOK.map(({ name }) => name.toLowerCase()).sort());
  });
  it('calls no two of them the same', () => expect(new Set(BOOK.map((species) => loreOf(species).epithet)).size).toBe(BOOK.length));
  it.each(BOOK.map((species) => [species.name, species] as const))('of %s keeps to the rules', (name, species) => {
    const lore = loreOf(species);
    for (const line of linesOf(lore)) {
      expect(line).not.toMatch(/[\u2014\u2018\u2019\u201c\u201d]/);
      expect(line).toBe(line.trim());
      expect(line.length).toBeGreaterThan(0);
    }
    expect(words(lore.epithet)).toBeLessThanOrEqual(6);
    expect(words(lore.diet)).toBeLessThanOrEqual(8);
    expect(words(lore.note.text)).toBeLessThanOrEqual(25);
    expect(lore.size).toMatch(/^[\d.,]+ m\b.*, \S/);
    const body = words([lore.origin, lore.nature, lore.gift, lore.growth].join(' '));
    expect(body).toBeGreaterThanOrEqual(130);
    expect(body).toBeLessThanOrEqual(200);
    for (const { text } of lore.secrets) { expect(words(text)).toBeGreaterThanOrEqual(30); expect(words(text)).toBeLessThanOrEqual(60); }
    expect(Object.keys(PEOPLE)).toContain(lore.note.by);
    expect(lore.rumour.toLowerCase()).not.toContain(name.toLowerCase());
  });
});
