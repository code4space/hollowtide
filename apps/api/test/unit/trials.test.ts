import { describe, expect, it } from 'vitest';
import { RANKS } from '../../src/content/affinity.js';
import { EVOLUTIONS, pathInto } from '../../src/content/evolutions.js';
import { TRIALS, trialOf, VOW_COUNTS, VOWS } from '../../src/content/trials.js';
import { speciesNamed } from '../../src/content/species.js';
import type { CreatureRow } from '../../src/db/schema.js';
import { buildReflection } from '../../src/engine/enemies.js';
import type { BattleState } from '../../src/engine/types.js';
import { newVow } from '../../src/engine/vow.js';
import { hasPassed, trialLock, trialView } from '../../src/modules/roster/trial-view.js';
import { outcomeText } from '../../src/modules/roster/trial-settle.js';
import { battle, dummy, fighter } from './combat-kit.js';

const into = speciesNamed('Buccanotter').id;
const path = pathInto(into)!;
const row = (values: Partial<CreatureRow> = {}) => ({ level: 1, affinity: 0, trials: {}, ...values }) as CreatureRow;

describe('every trial', () => {
  it('shows the later form, with two smaller ones or alone', () => {
    for (const { into: form, beside } of TRIALS) {
      const foes = buildReflection(trialOf(form.id)!);
      expect(foes[0]!.speciesId, form.name).toBe(form.id);
      expect([0, 2], form.name).toContain(beside.length);
      for (const foe of foes.slice(1)) expect(foe.stats.hp, form.name).toBeLessThan(foes[0]!.stats.hp);
      for (const { tier, evolvesFrom } of beside) expect(tier <= 3 && evolvesFrom === null, form.name).toBe(true);
    }
  });
  it('has a vow that this fight can keep', () => {
    for (const { into: form, vow, beside } of TRIALS) if (vow === 'eyesOnIt') expect(beside.length + 1, form.name).toBe(VOW_COUNTS.marked);
    expect(new Set(TRIALS.map(({ vow }) => vow))).toEqual(new Set(Object.keys(VOWS)));
  });
  it('is only there for the great ones', () => {
    for (const { great, to } of EVOLUTIONS) expect(Boolean(trialOf(to.id)), to.name).toBe(great);
    expect(trialView(EVOLUTIONS.find(({ great }) => !great)!, row())).toBeNull();
  });
});

describe('the way in', () => {
  it('opens five levels early, then with trust', () => {
    expect(trialLock(path, row({ level: 30 }))).toBe('Reach level 31');
    expect(trialLock(path, row({ level: 31 }))).toBe('Become Friendly with it');
    expect(trialLock(path, row({ level: 31, affinity: RANKS[2]!.at }))).toBeNull();
  });
  it('remembers each reflection by itself', () => {
    const tried = row({ level: 40, trials: { [into]: { tries: 3, passed: true } } });
    expect(trialView(path, tried)).toMatchObject({ tries: 3, passed: true, level: 36 });
    expect(hasPassed(tried, speciesNamed('Maelshield').id)).toBe(false);
  });
});

describe('what is said afterwards', () => {
  const ended = (winner: 0 | 1, broken: string | null = null): BattleState => {
    const state = battle([fighter('Brinepup', { creatureId: 'c' })], [dummy()]);
    return { ...state, winner, vow: { ...newVow(state, { id: 'nobodyFalls', creatureId: 'c' }), broken } };
  };
  const told = (state: BattleState, first = false, forfeited = false) => outcomeText(state, { name: 'Brinehelm', first, forfeited });
  it('names what broke the vow', () => expect(told(ended(0, 'It rained.'))).toBe('Won, but not in the way it was promised. It rained.'));
  it('is kind to whoever lost, and says what would have kept it', () => {
    expect(told(ended(1))).toContain('Guard before the big blow');
    expect(told(ended(1, 'It rained.'))).toMatch(/^It rained\. .*try again/);
  });
  it('knows a fight that was given up', () => expect(told(ended(1), false, true)).toMatch(/^You called Brinehelm back from the water.*Guard before the big blow/));
  it('is another line the second time', () => expect(told(ended(0), true)).not.toBe(told(ended(0))));
});
