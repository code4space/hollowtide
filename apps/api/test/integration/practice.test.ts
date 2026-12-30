import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BattleStep, BattleView, CreatureView, PracticeBoard, PracticeId, PracticeResult, Rehearsal } from '@hollowtide/contracts';
import { litMoves } from '../../scripts/asks.js';
import { DRILLS } from '../../src/content/drills/index.js';
import { JOURNEY } from '../../src/content/journey.js';
import { getLesson, LESSONS } from '../../src/content/practice.js';
import { battles, counters, creatures, ledger, players } from '../../src/db/schema.js';
import type { Player } from './adventure-kit.js';
import { attackWeakest, startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

const DRILL_IDS = LESSONS.filter(({ id }) => DRILLS[id]).map(({ id }) => id), TALKS = LESSONS.filter(({ id }) => !DRILLS[id]).map(({ id }) => id);
const boardOf = async (p: Player): Promise<PracticeBoard> => (await p.call('get', '/practice')).body;
const start = (p: Player, id: PracticeId) => p.call('post', `/practice/${id}/start`);
const finish = (p: Player, id: PracticeId) => p.call('post', `/practice/${id}/finish`);
const doneOn = ({ lessons }: PracticeBoard) => lessons.filter(({ done }) => done).map(({ id }) => id);
const paid = async (p: Player) => (await game.db.select().from(ledger).where(eq(ledger.playerId, p.id))).filter(({ source }) => source === 'practice');
const act = (p: Player, { id, version }: BattleView, action: object) => p.call('post', `/battles/${id}/actions`, { version, action });
// Tries what is lit until it is right, then plays on
async function play(p: Player, id: PracticeId, steps = Infinity): Promise<BattleStep> {
  const answer = await start(p, id);
  if (answer.status !== 201) throw new Error(JSON.stringify(answer.body));
  let step = answer.body as BattleStep;
  for (let i = 0; i < steps && step.battle.winner === null; i++) {
    const { battle } = step;
    let next: BattleStep | null = null;
    for (const action of battle.drill?.asks ? litMoves(battle) : [attackWeakest(battle)]) {
      const { status, body } = await act(p, battle, action);
      if (status === 200) { next = body; break; }
      expect([status, body.error.code]).toEqual([409, 'drill_step']);
    }
    if (!next) throw new Error(`${id} takes nothing it lights at "${battle.drill?.title}"`);
    step = next;
  }
  return step;
}

describe('the lessons', () => {
  it('are all on the board, and tell what a first time pays', async () => {
    const { lessons } = await boardOf(await game.join());
    expect(lessons.map(({ id }) => id)).toEqual(LESSONS.map(({ id }) => id));
    expect(lessons.filter(({ guided }) => guided).map(({ id }) => id)).toEqual(['turns', 'captain', 'together', 'weather']);
    for (const { id, battle, done, open, reward, teaches } of lessons) {
      expect([battle, done, open], id).toEqual([Boolean(DRILLS[id]), false, true]);
      expect(teaches.length, id).toBeGreaterThan(0);
      expect(reward).toEqual(getLesson(id).reward);
    }
  });
  it.each(DRILL_IDS)('%s starts with its own teams, can be played by what it lights, and pays once', async (id) => {
    const p = await game.join();
    const { reward } = getLesson(id);
    const { battle, opening } = (await start(p, id)).body as BattleStep;
    expect(battle).toMatchObject({ mode: 'practice', lesson: id, drill: { at: 1, result: null } });
    expect(opening!.drill).toBeNull();
    const names = (side: number) => opening!.units.filter((unit) => unit.side === side).map(({ name }) => name);
    const { team, foes, commands } = DRILLS[id]!;
    expect([names(0), names(1)]).toEqual([team.map(({ name }) => name), foes.map(({ name }) => name)]);
    expect(battle.captain?.commands.map((command) => command.id) ?? null).toEqual(commands ?? null);
    await p.call('post', `/battles/${battle.id}/forfeit`);
    expect(await paid(p)).toEqual([]);

    expect((await play(p, id)).battle).toMatchObject({ winner: 0, rewards: { balances: reward, trainerExp: 0, creatures: [] } });
    expect(doneOn(await boardOf(p))).toEqual([id]);
    expect((await play(p, id)).battle).toMatchObject({ winner: 0, rewards: { balances: {} } });
    expect(await paid(p)).toHaveLength(Object.keys(reward).length);
  });
  it('answer anything else with a reason, and nothing in the fight moves', async () => {
    const p = await game.join();
    const { battle } = (await start(p, 'turns')).body as BattleStep;
    const rowOf = async () => (await game.db.select().from(battles).where(eq(battles.id, battle.id)))[0]!;
    const before = await rowOf();
    for (const action of [{ type: 'defend' }, { type: 'attack', target: 'b1' }, { type: 'skill', skillId: 'loop', target: 'b0' }]) {
      const { status, body } = await act(p, battle, action);
      expect([status, body.error.code]).toEqual([409, 'drill_step']);
      expect(body.error.message.length).toBeGreaterThan(20);
    }
    expect(await rowOf()).toEqual(before);
    expect((await act(p, { ...battle, version: 9 }, { type: 'defend' })).body.error.code).toBe('stale_battle');
  });
  it('wait where they were left', async () => {
    const p = await game.join();
    const { battle } = await play(p, 'captain', 2);
    expect(battle.drill!.at).toBe(3);
    expect((await p.call('get', '/battles/active')).body.battle).toEqual(battle);
  });
  it('take a double press once', async () => {
    const p = await game.join();
    const { battle } = (await start(p, 'turns')).body as BattleStep;
    const answers = await Promise.all([1, 2].map(() => act(p, battle, { type: 'attack', target: 'b0' })));
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect((await p.call('get', '/battles/active')).body.battle.drill.at).toBe(2);
  });
  it('from before there were drills are played on as they were', async () => {
    const p = await game.join();
    const { battle } = (await start(p, 'turns')).body as BattleStep;
    await game.rigState(battle.id, (state) => { delete state.drill; delete state.luck; });
    const { body } = await act(p, battle, { type: 'defend' });
    expect((body as BattleStep).battle.drill).toBeNull();
    expect((await game.playOut(p, body.battle)).battle.winner).not.toBeNull();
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
  it('pay nothing to somebody who leaves, and can be tried again', async () => {
    const p = await game.join();
    const { battle } = await play(p, 'turns', 3);
    expect((await p.call('post', `/battles/${battle.id}/forfeit`)).body.battle).toMatchObject({ winner: 1, rewards: { balances: {} } });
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
    for (const id of DRILL_IDS) await play(p, id);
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
