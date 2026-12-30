import { describe, expect, it } from 'vitest';
import { SPOTS } from '../../src/content/cove.js';
import { FINDS } from '../../src/content/finds.js';
import { findGoal } from '../../src/content/goals.js';
import { MISSIONS } from '../../src/content/goals/missions.js';
import { findIsland } from '../../src/content/islands.js';
import { speciesNamed } from '../../src/content/species.js';

const EM_DASH = '\u2014';

describe('mission finds', () => {
  it('all lie somewhere that can be reached', () => {
    for (const { id, at } of FINDS) {
      const place = 'spot' in at ? SPOTS.find((spot) => spot.id === at.spot) : findIsland(at.island)?.nodes.find((node) => node.id === at.node);
      expect(place, id).toBeDefined();
    }
  });
  it('belong to a mission that counts them', () => {
    for (const { id, mission } of FINDS) {
      const { measure, target } = findGoal(mission)!;
      const without = (missing: string) => (measure as (facts: unknown) => number)({ found: (find: string) => find !== missing });
      expect(without(id), id).toBe(target - 1);
      expect(without('nothing'), id).toBe(target);
    }
  });
  it('are written short, with no two alike', () => {
    expect(new Set(FINDS.flatMap(({ id, name, text }) => [id, name, text])).size).toBe(FINDS.length * 3);
    for (const { name, text, company } of FINDS) {
      expect(`${name}${text}${company?.text ?? ''}`).not.toContain(EM_DASH);
      expect(text.length, name).toBeLessThanOrEqual(180);
    }
  });
  it('lead to Familiars that cannot be met any other way', () => {
    const joining = MISSIONS.flatMap(({ familiar }) => familiar ?? []);
    expect(joining).toEqual(['TBoy', 'Cupidkodok']);
    for (const name of joining) expect(speciesNamed(name).source).toBe('mission');
  });
});
