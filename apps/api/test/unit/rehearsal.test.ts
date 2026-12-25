import { describe, expect, it } from 'vitest';
import { SPECIES } from '../../src/content/species.js';
import { skillsFor, ultimateOf } from '../../src/content/skills.js';
import { rehearse } from '../../src/modules/practice/rehearsal.js';
import { visible } from './ability-kit.js';
import { only } from './combat-kit.js';

describe('a rehearsal', () => {
  it.each(SPECIES)('of $name shows its ultimate from start to end', (species) => {
    const { battle, after, events } = rehearse(species);
    const [move] = only(events, 'move');
    expect(move).toMatchObject({ name: ultimateOf(species).name, style: 'ultimate' });
    expect(events.some(({ t }) => t === 'turn' || t === 'round')).toBe(false);
    expect(visible(events).length).toBeGreaterThan(0);
    expect([battle.version, after.version]).toEqual([1, 2]);
    expect(battle.activeUnit).toBe(move!.unit);
  });
  it('works from the other side, and for every skill', () => {
    for (const species of SPECIES) {
      expect(only(rehearse(species, { side: 1 }).events, 'move')[0], species.name).toMatchObject({ style: 'ultimate' });
      for (const { id } of skillsFor(species)) expect(only(rehearse(species, { skillId: id }).events, 'move')[0], id).toMatchObject({ id });
    }
  });
  it('has somebody to revive for whoever revives', () => {
    for (const species of SPECIES.filter((each) => ultimateOf(each).effects.some(({ kind }) => kind === 'revive'))) {
      expect(only(rehearse(species).events, 'revive')).toHaveLength(1);
    }
  });
});
