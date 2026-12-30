import { describe, expect, it } from 'vitest';
import type { BattleAction } from '@hollowtide/contracts';
import { duelSetup } from '../../src/content/duels.js';
import type { KitId } from '../../src/content/roster.js';
import { SPECIES, speciesNamed } from '../../src/content/species.js';
import { chooseIntent, optionsFor } from '../../src/engine/ai.js';
import { createBattle } from '../../src/engine/battle.js';
import { activeUnit } from '../../src/engine/rules.js';
import type { BattleState, Grade, Unit, UnitSetup } from '../../src/engine/types.js';
import { act, battle, condition, lastOf, slotOf, unit } from './combat-kit.js';

const GRADES: Grade[] = ['wild', 'trainer', 'elite', 'boss'];
const NEW: KitId[] = ['cupidkodok', 'tboy', 'nyaminyut', 'nyamelody', 'snuffox', 'floeling', 'fizzard', 'threadle', 'trumpetal', 'parasquall', 'glasshush', 'tumbleslate',
  'nyumbra', 'crumbino', 'chimlet', 'capybarrow', 'aspicle', 'egretful', 'hibernaut', 'chinchillow', 'stingalong', 'monocalf', 'dragonflute', 'astrolabrador', 'waddlet', 'jouley'];
// Rare abilities show in every fifth fight
const FIGHTS = 24;
const wear = (of: Unit, ...worn: Unit['conditions']) => { of.conditions.push(...worn); };
const named = (action: BattleAction) => (action.type === 'skill' ? `${action.skillId} ${action.target}` : action.type);
// Worth of a move as the best grade sees it, without noise
const worth = (state: BattleState, wanted: string) =>
  Math.max(...optionsFor(state, activeUnit(state)!, 'elite').filter(({ action }) => named(action).startsWith(wanted)).map(({ score }) => score));
// Real numbers, so blows weigh what they weigh in a duel
const real = (name: string, spd: number): UnitSetup => { const setup = duelSetup(speciesNamed(name)); return { ...setup, stats: { ...setup.stats, spd } }; };
const start = (name: string, foes = 2) =>
  battle([real(name, 900), real('Slagbuck', 500), real('Slagbuck', 499)], Array.from({ length: foes }, (_, i) => real('Slagbuck', 100 - i)));

describe('every grade', () => {
  it.each(GRADES)('uses every new ability now and then as a foe (%s)', (grade) => {
    const used = new Set<string>();
    for (const kit of NEW) for (let seed = 1; seed <= FIGHTS; seed++) {
      const others = SPECIES.filter((species) => species.kit !== kit);
      const crew = [lastOf(kit), others[(seed * 7) % others.length]!, others[(seed * 13 + 5) % others.length]!].map(duelSetup);
      let { state, events } = createBattle({ seed, teams: [[1, 2, 3].map((i) => duelSetup(others[(seed * 17 * i) % others.length]!)), crew], ai: [null, grade], roundLimit: 15 });
      for (;;) {
        for (const event of events) if (event.t === 'move' && event.unit === 'b0') used.add(event.name);
        if (state.winner !== null) break;
        ({ state, events } = act(state, chooseIntent(state, activeUnit(state)!, 'elite', 0).action));
      }
    }
    const missing = NEW.flatMap((kit) => ([0, 1, 2] as const).map((slot) => slotOf(lastOf(kit), slot).name)).filter((name) => !used.has(name));
    expect(missing).toEqual([]);
  }, 40_000);
});

describe('the best grade', () => {
  it('swallows where there is something to swallow', () => {
    const state = start('Nyaminyut');
    wear(unit(state, 'b1'), condition('atkUp', 0.3, 3, 'b1'));
    expect(worth(state, 'nyam b1')).toBeGreaterThan(worth(state, 'nyam b0'));
    unit(state, 'a1').status = { kind: 'burn', turns: 3 };
    expect(worth(state, 'nyam a1')).toBeGreaterThan(worth(state, 'nyam a2'));
    // Never frees a foe from its fire
    unit(state, 'b0').status = { kind: 'burn', turns: 3 };
    expect(worth(state, 'nyam b0')).toBeLessThan(worth(state, 'nyam a2'));
  });
  it('waits with Nyut until it has a belly full', () => {
    const empty = start('Nyaminyut');
    const full = start('Nyaminyut');
    wear(unit(full, 'a0'), { ...condition('echoes', 0), stock: 3 });
    expect(worth(full, 'nyut')).toBeGreaterThan(worth(empty, 'nyut') * 1.25);
  });
  it('puts out the fire of whoever burns', () => {
    const state = start('Vixtinguish');
    unit(state, 'b1').status = { kind: 'burn', turns: 1 };
    expect(worth(state, 'lastLight b1')).toBeGreaterThan(worth(state, 'lastLight b0'));
  });
  it('calls no storm on itself', () => {
    const first = start('Buoyant');
    const later = start('Buoyant');
    unit(later, 'b0').spd = 2000;
    expect(worth(later, 'stormWarning')).toBeGreaterThan(worth(first, 'stormWarning'));
  });
  it('keeps rolling once it has some speed', () => {
    const state = start('Tumbleslate');
    const before = worth(state, 'attack');
    wear(unit(state, 'a0'), condition('rolling', 0.9, 0));
    expect(worth(state, 'attack')).toBeLessThan(before);
    expect(worth(state, 'roll')).toBeGreaterThan(worth(state, 'attack'));
  });
  it('raises no second glass over a whole one', () => {
    const fresh = start('Glasshush');
    const covered = start('Glasshush');
    wear(unit(covered, 'a0'), { ...condition('glass', 0.45, 3), stock: 100_000 });
    expect(worth(covered, 'underGlass')).toBeLessThan(worth(fresh, 'underGlass'));
  });
  it('lights no long fuse when it will not live to see it', () => {
    const well = start('Finalizard');
    const dying = start('Finalizard');
    unit(dying, 'a0').hp = 1;
    for (const state of [well, dying]) for (const id of ['b0', 'b1']) unit(state, id).luredTo = 'a0';
    expect(worth(dying, 'grandFinale')).toBeLessThan(worth(well, 'grandFinale'));
  });
  it('ties a string where two are hurt', () => {
    const state = start('Cupidkodok');
    unit(state, 'a1').hp = 1200;
    const alone = worth(state, 'heartstring a1');
    unit(state, 'a2').hp = 1200;
    expect(worth(state, 'heartstring a1')).toBeGreaterThan(alone);
  });
  it('gives its barrier to who needs it, not to who is safe', () => {
    const state = start('Floemperor', 1);
    Object.assign(unit(state, 'b0'), { luredTo: 'a1' });
    expect(worth(state, 'roomForOne a1')).toBeGreaterThan(worth(state, 'roomForOne a2'));
  });
});
