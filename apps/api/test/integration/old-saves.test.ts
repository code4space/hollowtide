import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AdventureStep, BattleStep, TowerStep } from '@hollowtide/contracts';
import { battles, expeditions, towerRuns } from '../../src/db/schema.js';
import type { BattleState } from '../../src/engine/types.js';
import { look, setOut, win } from './adventure-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

const SAVED = JSON.parse(readFileSync(new URL('../fixtures/old-battles.json', import.meta.url), 'utf8')) as { name: string; state: BattleState }[];
const USED = { usedItems: ['balm'] };

describe('what was saved before the overhaul', () => {
  it.each(SAVED)('a battle goes on, and pays at its end: $name', async ({ state }) => {
    const p = await game.join();
    await game.db.insert(battles).values({ playerId: p.id, mode: 'normal', state: structuredClone(state) });
    const { battle } = (await p.call('get', '/battles/active')).body as BattleStep;
    expect(battle).toMatchObject({ round: state.round, captain: null, summons: [], lesson: null });
    await game.rig(battle.id, (unit) => { if (unit.side === 1) Object.assign(unit, { hp: Math.min(unit.hp, 1), barrier: 0, atk: 1, def: 1 }); });
    const end = await game.playOut(p, battle);
    expect(end.battle).toMatchObject({ winner: 0, rewards: { balances: { draw: expect.any(Number) } } });
  });
  it('a journey goes on with a team that had used its items', async () => {
    const { p, move, step } = await setOut(game, 'drybell');
    const { id, team } = step.adventure.expedition!;
    await game.db.update(expeditions).set({ team: team.map(({ creatureId }) => ({ creatureId, health: 0.6, ...USED })) }).where(eq(expeditions.id, id));
    const there = (await look(p)).expedition!;
    for (const member of there.team) {
      expect(member.health).toBe(60);
      expect(member).not.toHaveProperty('usedItems');
    }
    await win(game, p, (await move('landing')).body as AdventureStep);
    expect((await look(p)).expedition!.moves).not.toEqual([]);
  });
  it('a climb goes on as well', async () => {
    const p = await game.join();
    const { tower } = (await p.call('post', '/tower/runs', { creatureIds: [p.starterId], floor: 1 })).body as TowerStep;
    const { id } = tower.run!;
    await game.db.update(towerRuns).set({ team: [{ creatureId: p.starterId, health: 0.5, ...USED }], boons: ['pockets'] }).where(eq(towerRuns.id, id));
    const { battle } = (await p.call('post', `/tower/runs/${id}/climb`)).body as TowerStep;
    expect(battle!.opening!.units[0]!.hp / battle!.opening!.units[0]!.maxHp).toBeCloseTo(0.5, 1);
  });
});
