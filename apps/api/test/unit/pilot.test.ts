import { describe, expect, it } from 'vitest';
import type { BattleAction, SleeperId, Stance } from '@hollowtide/contracts';
import { FIRST_COMMANDS } from '../../src/content/captain.js';
import { STANCES } from '../../src/content/mate.js';
import { SLEEPERS } from '../../src/content/sleepers.js';
import { applyAction, createBattle } from '../../src/engine/battle.js';
import { buildEnemies, buildSleeper } from '../../src/engine/enemies.js';
import { decide, pilot } from '../../src/engine/pilot.js';
import { activeUnit } from '../../src/engine/rules.js';
import type { BattleState } from '../../src/engine/types.js';
import { divers, grownCrew, GROWTH } from '../../scripts/crews.js';
import { battle, dummy, fighter, unit } from './combat-kit.js';

const IDS = STANCES.map(({ id }) => id);
const plan = (state: BattleState, stance: Stance = 'balanced') => decide(state, activeUnit(state)!, stance);
const arena = (seed: number, grown: (typeof GROWTH)[number] = GROWTH[1]): BattleState => {
  const team = grownCrew({ rng: seed * 7919 }, 30, grown);
  return createBattle({ seed, teams: [team, buildEnemies({ rng: seed * 104_729 }, 'normal', team)], ai: [null, 'trainer'], commands: [FIRST_COMMANDS, null] }).state;
};
const dive = (id: SleeperId, seed = 1): BattleState =>
  createBattle({ seed, teams: [divers({ rng: seed * 7919 }, SLEEPERS.find((each) => each.id === id)!.depths[1].level), buildSleeper({ id, depth: 1 })], ai: [null, 'elite'], sleeper: { id, depth: 1 }, commands: [FIRST_COMMANDS, null] }).state;
function playOut(start: BattleState, stance: Stance, look: (state: BattleState, action: BattleAction) => void = () => {}) {
  let state = start;
  for (let i = 0; state.winner === null; i++) {
    if (i > 400) throw new Error('No end');
    const action = pilot(state, activeUnit(state)!, stance);
    look(state, action);
    state = applyAction(state, 0, action).state;
  }
  return state;
}

describe('the first mate in a fight', () => {
  // Fast enough to go first, with nothing announced
  const alone = (...foes: ReturnType<typeof dummy>[]) => battle([fighter('Slagmaw', { spd: 200 })], foes, { ai: 'wild' });

  it('finishes whoever is about to fall', () => {
    const state = alone(dummy(), dummy(), dummy());
    unit(state, 'b2').hp = 5;
    for (const stance of ['balanced', 'aggressive', 'defensive'] as const) {
      const { action, reason, about } = plan(state, stance);
      const after = applyAction(state, 0, action).state;
      expect(unit(after, 'b2').hp, stance).toBe(0);
      expect(reason).toBe('fells');
      expect(about!.id).toBe('b2');
    }
  });
  it('says so when one blow ends it', () => {
    const state = alone(dummy());
    unit(state, 'b0').hp = 5;
    expect(plan(state).reason).toBe('ends');
  });
  it('mends in time, and never the whole', () => {
    const crew = () => battle([fighter('Lullamoth', { spd: 200 }), fighter('Slagmaw', { spd: 90 })], [dummy()], { ai: 'wild' });
    const restores = ({ action }: ReturnType<typeof plan>, state: BattleState) => {
      const after = applyAction(state, 0, action).state;
      return unit(after, 'a1').hp > unit(state, 'a1').hp;
    };
    const hurt = crew();
    unit(hurt, 'a1').hp = Math.round(unit(hurt, 'a1').maxHp * 0.25);
    const whole = crew();
    expect(IDS.filter((stance) => restores(plan(hurt, stance), hurt)).length).toBeGreaterThan(0);
    for (const stance of IDS) expect(['mends', 'rescues', 'mend']).not.toContain(plan(whole, stance).reason);
  });
  it('changes nothing about the battle by thinking', () => {
    const state = arena(3);
    const before = structuredClone(state);
    for (const stance of IDS) plan(state, stance);
    expect(state).toEqual(before);
  });
  it('has no idea of the dice to come', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const state = arena(seed);
      for (const stance of IDS) expect(plan({ ...state, rng: 987_654 + seed }, stance)).toMatchObject({ action: plan(state, stance).action });
    }
  });
});

describe('commands', () => {
  it('come before the move and leave the turn alone', () => {
    const words: string[] = [];
    for (let seed = 1; seed <= 6; seed++) playOut(arena(seed), 'balanced', (state, action) => {
      if (action.type !== 'command') return;
      words.push(action.commandId);
      expect(activeUnit(applyAction(state, 0, action).state)!.id).toBe(activeUnit(state)!.id);
    });
    expect(new Set(words).size).toBeGreaterThan(1);
  });
  it('are held back when nothing calls for them', () => {
    const state = battle([fighter('Slagmaw', { spd: 200 })], [dummy()], { ai: 'wild', commands: [['mend', 'brace'], null] });
    state.captains![0]!.resolve = 1;
    for (const stance of IDS) expect(plan(state, stance).action.type).not.toBe('command');
  });
});

describe('the four orders', () => {
  it('lead to different fights', () => {
    const plans = (stance: Stance) => Array.from({ length: 12 }, (_, i) => JSON.stringify(plan(arena(i + 1), stance).action));
    const [steady, press, hold] = (['balanced', 'aggressive', 'defensive'] as const).map(plans);
    expect(press).not.toEqual(steady);
    expect(hold).not.toEqual(steady);
    expect(hold).not.toEqual(press);
  });
  it('press on is quicker, hold the line keeps whoever is worst off healthier', () => {
    const totals = (stance: Stance) => {
      let [rounds, worst] = [0, 0];
      for (let seed = 1; seed <= 72; seed++) {
        const end = playOut(arena(seed, GROWTH[seed % 4]!), stance);
        rounds += end.round;
        worst += Math.min(...end.units.filter(({ side }) => side === 0).map(({ hp, maxHp }) => hp / maxHp));
      }
      return { rounds, worst };
    };
    const [press, hold] = [totals('aggressive'), totals('defensive')];
    expect(press.rounds).toBeLessThan(hold.rounds);
    expect(press.worst).toBeLessThan(hold.worst);
  });
});

describe('great beasts', () => {
  it.each(SLEEPERS.map(({ id }) => id))('plays %s to the end in every order, with allowed moves only', (id) => {
    for (const stance of IDS) expect(playOut(dive(id), stance).winner).not.toBeNull();
  });
  it('minds the rule only when told to', () => {
    const reasonsIn = (stance: Stance) => {
      const reasons = new Set<string>();
      playOut(dive('harrowhull', 2), stance, (state) => reasons.add(plan(state, stance).reason));
      return reasons;
    };
    expect([...reasonsIn('boss')]).toEqual(expect.arrayContaining(['part', 'window']));
    expect(reasonsIn('balanced').has('part')).toBe(false);
  });
  it('varies its moves for the one who listens', () => {
    const repeated = (stance: Stance) => {
      let [again, total] = [0, 0];
      for (let seed = 1; seed <= 4; seed++) playOut(dive('axolullaby', seed), stance, ({ sleeper }, { type }) => {
        if (type === 'command' || !sleeper!.kept.last) return;
        total += 1;
        again += Number(type === sleeper!.kept.last);
      });
      return again / total;
    };
    expect(repeated('boss')).toBeLessThan(repeated('balanced') * 0.75);
  });
});

it('thinks fast', () => {
  let [spent, count] = [0, 0];
  for (let seed = 1; seed <= 6; seed++) {
    let last = performance.now();
    playOut(arena(seed, GROWTH[3]), 'boss', () => { spent += performance.now() - last; count += 1; last = performance.now(); });
  }
  expect(spent / count).toBeLessThan(15);
});
