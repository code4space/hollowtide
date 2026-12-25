import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BattleAction, BattleStep, BattleView, CreatureView, PracticeBoard, PracticeId, PracticeResult, Rehearsal } from '@hollowtide/contracts';
import { JOURNEY } from '../../src/content/journey.js';
import { getLesson, LESSONS } from '../../src/content/practice.js';
import { counters, creatures, ledger, players } from '../../src/db/schema.js';
import { FIRST_SWELL } from '../../src/engine/vitals.js';
import type { Player } from './adventure-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

const FIGHTS = LESSONS.filter(({ fight }) => fight).map(({ id }) => id), TALKS = LESSONS.filter(({ fight }) => !fight).map(({ id }) => id);
const boardOf = async (p: Player): Promise<PracticeBoard> => (await p.call('get', '/practice')).body;
const start = (p: Player, id: PracticeId) => p.call('post', `/practice/${id}/start`);
const finish = (p: Player, id: PracticeId) => p.call('post', `/practice/${id}/finish`);
const doneOn = ({ lessons }: PracticeBoard) => lessons.filter(({ done }) => done).map(({ id }) => id);
const paid = async (p: Player) => (await game.db.select().from(ledger).where(eq(ledger.playerId, p.id))).filter(({ source }) => source === 'practice');
async function play(p: Player, id: PracticeId, win = true): Promise<BattleStep> {
  const answer = await start(p, id);
  if (answer.status !== 201) throw new Error(JSON.stringify(answer.body));
  const { battle } = answer.body as BattleStep;
  await game.rig(battle.id, (unit) => {
    if ((unit.side === 1) === win) Object.assign(unit, { hp: 1, maxHp: 1, barrier: 0, atk: 1, def: 1 });
    else unit.atk = 9999;
  });
  return game.playOut(p, battle);
}

describe('the lessons', () => {
  it('are all on the board, and tell what a first time pays', async () => {
    const { lessons } = await boardOf(await game.join());
    expect(lessons.map(({ id }) => id)).toEqual(LESSONS.map(({ id }) => id));
    for (const { id, battle, done, open, reward } of lessons) {
      expect([battle, done, open], id).toEqual([Boolean(getLesson(id).fight), false, true]);
      expect(reward).toEqual(getLesson(id).reward);
    }
  });
  it.each(FIGHTS)('%s starts with its own teams, and pays once', async (id) => {
    const p = await game.join();
    const { fight, reward } = getLesson(id);
    const { battle, opening } = (await start(p, id)).body as BattleStep;
    expect(battle).toMatchObject({ mode: 'practice', lesson: id });
    const names = (side: number) => opening!.units.filter((unit) => unit.side === side).map(({ name }) => name);
    expect([names(0), names(1)]).toEqual([fight!.team, fight!.foes]);
    expect(battle.captain?.commands.map((command) => command.id) ?? null).toEqual(fight!.commands ?? null);
    expect(opening!.momentum[0]).toBe(fight!.ahead?.momentum ?? FIRST_SWELL);
    await p.call('post', `/battles/${battle.id}/forfeit`);
    expect(await paid(p)).toEqual([]);

    expect((await play(p, id)).battle.rewards).toMatchObject({ balances: reward, trainerExp: 0, creatures: [] });
    expect(doneOn(await boardOf(p))).toEqual([id]);
    const again = await play(p, id);
    expect(again.battle).toMatchObject({ winner: 0, rewards: { balances: {} } });
    expect(await paid(p)).toHaveLength(Object.keys(reward).length);
  });
  it.each(FIGHTS)('%s can be won by somebody who follows the forecast', async (id) => {
    const p = await game.join();
    const { battle } = (await start(p, id)).body as BattleStep;
    const strongest = ({ forecast, units }: BattleView): BattleAction => {
      const wall = units.find(({ side, hp, effects }) => side === 1 && hp > 0 && effects.taunting)?.id;
      const [best] = forecast.filter(({ target }) => !wall || target === wall).sort((a, b) => b.damage - a.damage);
      if (!best) return { type: 'defend' };
      const { action, target } = best;
      return action === 'attack' || action === 'ultimate' ? { type: action, target } : { type: 'skill', skillId: action, target };
    };
    expect((await game.playOut(p, battle, strongest)).battle.winner).toBe(0);
  });
  it.each(TALKS)('%s has nobody to fight, and pays once at its end', async (id) => {
    const p = await game.join();
    const refused = await start(p, id);
    expect([refused.status, refused.body.error.code]).toEqual([422, 'no_fight']);
    const { board, balances }: PracticeResult = (await finish(p, id)).body;
    expect(balances).toEqual(getLesson(id).reward);
    expect(doneOn(board)).toEqual([id]);
    const again = await Promise.all([finish(p, id), finish(p, id)]);
    for (const { status, body } of again) expect([status, body.balances]).toEqual([200, {}]);
    expect(await paid(p)).toHaveLength(Object.keys(getLesson(id).reward).length);
  });
  it('that are fights cannot be finished by saying so', async () => {
    const p = await game.join();
    const { status, body } = await finish(p, 'turns');
    expect([status, body.error.code]).toEqual([422, 'fight_first']);
    expect((await p.call('post', '/practice/juggling/start')).status).toBe(400);
    expect(await paid(p)).toEqual([]);
  });
  it('pay nothing for a loss, and can be tried again', async () => {
    const p = await game.join();
    expect((await play(p, 'turns', false)).battle).toMatchObject({ winner: 1, rewards: { balances: {} } });
    expect(doneOn(await boardOf(p))).toEqual([]);
    expect((await play(p, 'turns')).battle.rewards!.balances).toEqual(getLesson('turns').reward);
  });
  it('leave no mark: no record, no tally, no exp, no memories', async () => {
    const p = await game.join();
    const look = async () => ({
      record: (await p.call('get', '/player')).body.record, level: (await p.call('get', '/player')).body.level,
      tallies: (await game.db.select().from(counters).where(eq(counters.playerId, p.id))).map(({ key, period, value }) => [key, period, value]).sort(),
      crew: await game.db.select().from(creatures).where(eq(creatures.playerId, p.id)), loadout: (await game.db.select().from(players).where(eq(players.id, p.id)))[0]!.loadout,
    });
    const before = await look();
    for (const id of FIGHTS) await play(p, id);
    await play(p, 'turns', false);
    expect(await look()).toEqual(before);
  });
  it('take the place of any other battle while they last', async () => {
    const p = await game.join();
    const { battle } = (await start(p, 'turns')).body as BattleStep;
    for (const answer of [await start(p, 'elements'), await p.call('post', '/battles', { mode: 'normal', creatureIds: [p.starterId] })]) expect([answer.status, answer.body.error.code]).toEqual([409, 'battle_active']);
    expect((await p.call('get', '/battles/active')).body.battle).toMatchObject({ id: battle.id, lesson: 'turns' });
  });
  it('open with what they teach', async () => {
    const p = await game.join();
    await game.db.update(players).set({ journeyStep: JOURNEY.findIndex(({ id }) => id === 'landing') }).where(eq(players.id, p.id));
    expect((await boardOf(p)).lessons.filter(({ open }) => open).map(({ id }) => id)).toEqual(['turns', 'elements']);
    expect((await start(p, 'turns')).status).toBe(201);
    for (const answer of [await start(p, 'together'), await start(p, 'captain'), await finish(p, 'evolution'), await finish(p, 'catching')]) expect([answer.status, answer.body.error.code]).toEqual([403, 'feature_locked']);
  });
});

describe('a rehearsal', () => {
  it('shows the ultimate of an own Familiar, and costs nothing', async () => {
    const [p, other] = [await game.join(), await game.join()];
    const { battle, after, events }: Rehearsal = (await p.call('get', `/roster/${p.starterId}/rehearsal`)).body;
    expect(battle.units.length).toBeGreaterThan(3);
    expect(events.some((event) => event.t === 'move' && event.style === 'ultimate')).toBe(true);
    expect(after.momentum[0]).toBeLessThan(battle.momentum[0]);
    expect((await p.call('get', '/battles/active')).body.battle).toBeNull();
    expect((await p.call('get', `/roster/${other.starterId}/rehearsal`)).status).toBe(404);
  });
  it('shows any skill it has, also one that still sleeps, and nobody else\'s', async () => {
    const p = await game.join();
    const { skills } = (await p.call('get', `/roster/${p.starterId}`)).body as CreatureView;
    for (const { id } of skills) {
      const { events }: Rehearsal = (await p.call('get', `/roster/${p.starterId}/rehearsal?skill=${id}`)).body;
      expect(events.find((event) => event.t === 'move')).toMatchObject({ id });
    }
    expect((await p.call('get', `/roster/${p.starterId}/rehearsal?skill=nothing`)).body.error.code).toBe('unknown_skill');
  });
});
