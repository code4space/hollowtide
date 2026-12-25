import { afterEach, describe, expect, it } from 'vitest';
import type { DuelClock } from '../../src/content/duels.js';
import { endDuel } from '../../src/modules/duel/match.js';
import { openArena, PATIENT, until, type Arena } from './duel-kit.js';

let arena: Arena;
afterEach(() => arena.close());

async function duelOn(clock: Partial<DuelClock>, kind: 'ranked' | 'friendly' = 'friendly') {
  arena = await openArena({ ...PATIENT, ...clock });
  const [a, b] = [await arena.enter(), await arena.enter()];
  return { a, b, duel: await arena.meet(a, b, kind) };
}

describe('the turn clock', () => {
  it('defends for a silent player, and forgets the miss once they act', async () => {
    const { a, b } = await duelOn({ turn: 700 });
    const missedTurn = (one: typeof a) => until(() => one.steps().find((step) => step.missed !== null), 'a missed turn');
    const [seenByA, seenByB] = await Promise.all([missedTurn(a), missedTurn(b)]);
    // Whoever was silent, a slow machine may be late to look
    const [player, own, others] = seenByA.missed === 0 ? [a, seenByA, seenByB] : [b, seenByB, seenByA];
    expect(own).toMatchObject({ missed: 0, duel: { missesLeft: 2, result: null } });
    expect(own.events).toContainEqual(expect.objectContaining({ t: 'move', name: 'Defend' }));
    expect(others).toMatchObject({ missed: 1, duel: { missesLeft: 3 } });
    await until(async () => {
      const turn = await arena.turnOf(a, b);
      return turn.player === player && (await player.act(turn.duel)).status === 200;
    }, 'an answer in time');
    await until(() => player.steps().at(-1)!.duel.missesLeft === 3, 'a clean slate');
  });

  it('ends the duel after three misses in a row', async () => {
    const { a, b, duel } = await duelOn({ turn: 120 }, 'ranked');
    await until(() => [a, b].every((player) => player.steps().at(-1)?.duel.result), 'the end');
    const [mine, theirs] = [(await a.current())!, (await b.current())!];
    expect(mine).toMatchObject({ id: duel.id, result: { ending: 'timeout' } });
    const loser = mine.battle.winner === 1 ? mine : theirs;
    expect(loser).toMatchObject({ missesLeft: 0, result: { ratingChange: -16 }, battle: { rewards: { balances: {} } } });
  });

  it('gives less time after an item, never more than a full turn', async () => {
    const { a, b } = await duelOn({ turn: 3000, afterItem: 1000 });
    const { player, duel } = await arena.turnOf(a, b);
    const { items } = duel.battle.units.find(({ id }) => id === duel.battle.activeUnit)!;
    const { status, body } = await player.act(duel, { type: 'item', itemId: items[0]!.id });
    expect(status).toBe(200);
    expect(body.duel.battle.activeUnit).toBe(duel.battle.activeUnit);
    expect(body.duel.turnLeft).toBeLessThanOrEqual(duel.turnLeft!);
  });
});

it('lets go of a duel that ended behind its back', async () => {
  const { a, b, duel } = await duelOn({ turn: 400 });
  // As if the news of the end had been lost
  await endDuel(arena.game.db, duel.id, 0, 'forfeit', PATIENT);
  expect(arena.live.room.isDueling(a.id)).toBe(true);
  await until(() => !arena.live.room.isDueling(a.id) && !arena.live.room.isDueling(b.id), 'both to be free');
});

describe('leaving', () => {
  it('loses the duel when the time to return runs out', async () => {
    const { a, b } = await duelOn({ comeBack: 250 }, 'ranked');
    await a.leave();
    const end = await until(() => b.steps().find(({ duel }) => duel.result), 'the end');
    expect(end.duel).toMatchObject({ result: { ending: 'left', ratingChange: 16 }, battle: { winner: 0 } });
    expect(await a.current()).toMatchObject({ result: { ending: 'left', ratingChange: -16 }, battle: { winner: 1 } });
  });

  it('counts for nobody when both are gone, even after a restart', async () => {
    const { a, b } = await duelOn({ comeBack: 250 }, 'ranked');
    await arena.restart();
    const end = await until(async () => { const duel = await a.current(); return duel?.result && duel; }, 'the end');
    expect(end).toMatchObject({ result: { ending: 'void', ratingChange: 0 }, battle: { winner: null, rewards: null } });
    expect((await b.call('GET', '/duels/lobby')).body).toMatchObject({ rating: 1000, record: { wins: 0, losses: 0 } });
    await Promise.all([a.connect(), b.connect()]);
    expect(await arena.meet(a, b, 'ranked')).toMatchObject({ counted: true });
  });
});
