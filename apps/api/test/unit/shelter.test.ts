import { describe, expect, it } from 'vitest';
import type { BattleAction, BattleView, PracticeId } from '@hollowtide/contracts';
import { answerTo, openDrill, playDrill } from '../../src/engine/drills/index.js';
import { applyAction } from '../../src/engine/battle.js';
import { activeUnit, unitOf } from '../../src/engine/rules.js';
import type { BattleState } from '../../src/engine/types.js';
import { battleView } from '../../src/engine/view.js';

const see = (state: BattleState): BattleView => battleView(state, 0, { id: 'x', mode: 'practice', version: 1, rewards: null, islandId: null });
// The board before one of the asked steps of a drill
function boardOf(id: PracticeId, step: number): BattleState {
  let { state } = openDrill(id) as { state: BattleState };
  for (let i = 1; i < step; i++) ({ state } = playDrill(state, answerTo(state)!));
  return state;
}
const shelterOf = (state: BattleState, action: string) => see(state).shelter!.find((row) => row.action === action);
// What is announced now, before anybody gets ready
const announced = (state: BattleState, id: string) => see(state).units.flatMap(({ intent }) => intent?.hits ?? []).filter((hit) => hit.id === id).reduce((sum, { damage }) => sum + damage, 0);
// What really came through in that round
function lostBy(state: BattleState, action: BattleAction, id: string): number {
  let now = applyAction(state, 0, action);
  const { events } = now;
  while (now.state.round === state.round) {
    now = applyAction(now.state, 0, { type: 'attack', target: 'b0' });
    events.push(...now.events);
  }
  return events.reduce((sum, event) => sum + (event.t === 'damage' && event.unit === id ? event.amount - event.absorbed : 0), 0);
}
// A forecast is an average, with a few crits in it
const SPREAD = 0.06;
const expectClose = (told: number, real: number, before: number) => expect(Math.abs(told - real), `${told} told, ${real} came`).toBeLessThanOrEqual(1 + before * SPREAD);

describe('what a shelter leaves of the announced blows', () => {
  it('is told for Guard, and comes true', () => {
    const state = boardOf('turns', 3);
    const now = announced(state, 'a0');
    const [threat] = shelterOf(state, 'defend')!.threats;
    expect(threat).toMatchObject({ id: 'a0', falls: false });
    expect(threat!.damage).toBeLessThan(now);
    expectClose(threat!.damage, lostBy(state, { type: 'defend' }, 'a0'), now);
  });
  it('turns a blow that would fell into one that does not', () => {
    const state = boardOf('turns', 3);
    const now = announced(state, 'a0');
    Object.assign(unitOf(state, 'a0')!, { hp: now, barrier: 0 });
    expect(shelterOf(state, 'defend')!.threats[0]!.falls).toBe(false);
    unitOf(state, 'a0')!.hp = 1;
    expect(shelterOf(state, 'defend')!.threats[0]).toMatchObject({ falls: true });
  });
  it('is told for a command that covers the team, for each of them, and comes true', () => {
    const state = boardOf('captain', 2);
    const { threats } = shelterOf(state, 'brace')!;
    expect(threats.map(({ id }) => id)).toEqual(['a0', 'a1']);
    for (const { id, damage } of threats) expect(damage).toBeLessThan(announced(state, id));
    expectClose(threats[1]!.damage, lostBy(state, { type: 'command', commandId: 'brace' }, 'a1'), announced(state, 'a1'));
    for (const other of ['press', 'mend', 'gap']) expect(shelterOf(state, other), other).toBeUndefined();
  });
  it('leaves out commands that cannot be given, and everything while nobody aims', () => {
    const state = boardOf('captain', 3);
    expect(shelterOf(state, 'brace')).toBeUndefined();
    const calm = structuredClone(state);
    for (const unit of calm.units) unit.intent = null;
    expect(see(calm).shelter).toEqual([]);
  });
  it('changes nothing in the fight it looks at', () => {
    const state = boardOf('turns', 3);
    const before = structuredClone(state);
    see(state);
    expect(state).toEqual(before);
    expect(activeUnit(state)!.id).toBe('a0');
  });
});
