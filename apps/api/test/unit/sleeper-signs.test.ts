import { describe, expect, it } from 'vitest';
import type { BattleEvent } from '@hollowtide/contracts';
import { getSleeper, SLEEPERS } from '../../src/content/sleepers.js';
import { scriptHits } from '../../src/engine/forecast.js';
import { playScript } from '../../src/engine/sleepers/play.js';
import type { BattleState, Unit } from '../../src/engine/types.js';
import { hitsOn } from './combat-kit.js';
import { descend, mine, partIn, reach, see, untilTell } from './sleeper-kit.js';

const PHASES = [1, 2, 3] as const;
// Luck and critical hits lie between these
const [LEAST, MOST] = [0.8, 2.2];

function strikes(state: BattleState, unit: Unit, move: string) {
  const { skill } = getSleeper(state.sleeper!.id).moves[move]!;
  const target = mine(state)[0]!.id;
  const hits = scriptHits(state, unit, { type: 'script', move, target });
  const events: BattleEvent[] = [];
  const next = structuredClone(state);
  playScript({ state: next, events }, next.units.find(({ id }) => id === unit.id)!, { type: 'script', move, target });
  return { hits, events, crushes: skill.effects.some(({ kind }) => kind === 'crush') };
}

describe.each(SLEEPERS)('the sign above $species', ({ id, cycles }) => {
  it.each(PHASES)('tells what its moves will do in phase %i', (phase) => {
    const state = phase === 1 ? descend(id).state : reach(descend(id).state, phase);
    for (const [part, phases] of Object.entries(cycles)) for (const move of new Set(phases.flat())) {
      const { hits, events, crushes } = strikes(state, partIn(state, part), move);
      for (const unit of mine(state)) {
        const dealt = hitsOn(events, unit.id).reduce((sum, { amount }) => sum + amount, 0);
        const told = hits.find((hit) => hit.id === unit.id)?.damage ?? 0;
        if (!dealt) continue;
        if (crushes) expect(dealt, move).toBe(told);
        else { expect(dealt, move).toBeGreaterThanOrEqual(told * LEAST); expect(dealt, move).toBeLessThanOrEqual(told * MOST); }
      }
    }
  });
});

describe('a raised blow', () => {
  const raised = () => untilTell(descend('harrowhull').state, 'anchorDrop');
  const signOf = (state: BattleState) => see(state).units.find(({ id }) => id === partIn(state, 'anchor').id)!.intent!;

  it('shows its number as long as it is up', () => {
    const state = raised();
    const target = state.units.find(({ id }) => id === partIn(state, 'anchor').tell!.target)!;
    expect(signOf(state).hits).toEqual([{ id: target.id, damage: expect.any(Number), fells: expect.any(Boolean) }]);
  });
  it('warns when it is enough to fell', () => {
    const state = raised();
    state.units.find(({ id }) => id === partIn(state, 'anchor').tell!.target)!.hp = 1;
    expect(signOf(state).hits![0]!.fells).toBe(true);
  });
  it('threatens nobody while it is only being raised', () => {
    const state = descend('harrowhull').state;
    expect(scriptHits(state, partIn(state, 'anchor'), { type: 'script', move: 'anchorDrop', target: 'a0', winds: true })).toEqual([]);
  });
});
