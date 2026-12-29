import { describe, expect, it } from 'vitest';
import { duelSetup } from '../../src/content/duels.js';
import { CREST_MOMENTUM } from '../../src/content/mastery.js';
import { perksOf, STAR_RUNGS } from '../../src/content/perks.js';
import { passiveOf, PASSIVES, ultimateOf } from '../../src/content/skills.js';
import { speciesNamed } from '../../src/content/species.js';
import { expectedDamage } from '../../src/engine/damage.js';
import { ultimateDef } from '../../src/engine/rules.js';
import type { Perks } from '../../src/engine/types.js';
import { FIRST_SWELL } from '../../src/engine/vitals.js';
import { act, battle, cast, defend, dummy, fighter, only, unit, until } from './combat-kit.js';

const RADIANT: Perks = { radiant: true };

describe('what stars and mastery open', () => {
  it('comes one after another', () => {
    expect([1, 2, 3, 4, 5].map((star) => perksOf(star))).toEqual([{}, {}, { passive: 0.1 }, { passive: 0.1, ultimate: 0.06 }, { passive: 0.1, ultimate: 0.06, radiant: true }]);
    expect(perksOf(1, 2)).toEqual({});
    expect(perksOf(1, 5)).toEqual({ passive: 0.2, crest: true });
    expect(STAR_RUNGS.map(({ star }) => star)).toEqual([3, 4, 5]);
  });
  it('is told with the number it has', () => {
    for (const role of ['Tanker', 'Combat', 'Support'] as const) expect(passiveOf(role)).toEqual(PASSIVES[role]);
    expect(passiveOf('Tanker', 0.1).description).toBe('Takes 27.5% less damage');
  });
  it('makes each role passive stronger by that much', () => {
    const taken = (perks: Perks) => {
      const state = battle([fighter('Brinepup', { perks })], [dummy()]);
      return expectedDamage(state, unit(state, 'b0'), unit(state, 'a0'), { element: 'gale', power: 1 });
    };
    expect(taken({ passive: 0.2 }) / taken({})).toBeCloseTo(0.7 / 0.75);
    const healed = (perks: Perks) => {
      const state = battle([fighter('Dewmote', { spd: 900, perks })], [dummy()]);
      unit(state, 'a0').hp = 1000;
      return only(until(act(state, defend).state, 'a0').events, 'heal')[0]!.amount;
    };
    expect(healed({ passive: 0.2 }) / healed({})).toBeCloseTo(1.2, 1);
  });
  it('makes the ultimate stronger beside all training', () => {
    const { kit } = speciesNamed('Cinderkid');
    const skills = [{ rank: 5 }, { rank: 1 }, { rank: 1 }];
    const hit = (perks?: Perks) => ultimateDef({ kit, skills, perks }).effects.find((effect) => effect.kind === 'hit')!.power;
    const plain = ultimateOf({ kit }).effects.find((effect) => effect.kind === 'hit')!.power;
    expect(hit()).toBeCloseTo(plain * 1.12);
    expect(hit({ ultimate: 0.06 })).toBeCloseTo(plain * 1.12 * 1.06);
  });
  it('shortens only the first wait of the signature', () => {
    const waits = (perks: Perks) => {
      let state = battle([fighter('Cinderkid', { spd: 900, perks })], [dummy(1, { stats: { hp: 90_000, atk: 1, def: 900, spd: 1 } })]);
      const seen: number[] = [];
      for (let i = 0; i < 2; i++) {
        while (unit(state, 'a0').skills[2]!.cooldown > 0) state = until(act(state, defend).state, 'a0').state;
        const before = state.round;
        state = until(act(state, cast('stoke')).state, 'a0').state;
        while (unit(state, 'a0').skills[2]!.cooldown > 0) state = until(act(state, defend).state, 'a0').state;
        seen.push(state.round - before);
      }
      return seen;
    };
    const [first, second] = waits({});
    expect(waits(RADIANT)).toEqual([first! - 1, second]);
  });
  it('gives the Momentum of a crest once for each team', () => {
    const crest: Perks = { crest: true };
    const start = (...perks: Perks[]) => battle(perks.map((each) => fighter('Brinepup', { perks: each })), [dummy()]).momentum[0];
    expect([start({}), start(crest), start(crest, crest)]).toEqual([FIRST_SWELL, FIRST_SWELL + CREST_MOMENTUM, FIRST_SWELL + CREST_MOMENTUM]);
  });
  it('stays outside of duels', () => {
    expect(duelSetup(speciesNamed('Brinepup'))).not.toHaveProperty('perks');
  });
});
