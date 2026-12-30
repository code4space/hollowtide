import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BattleStep, CreatureView } from '@hollowtide/contracts';
import { speciesNamed, youngest } from '../../src/content/species.js';
import { battles, creatures } from '../../src/db/schema.js';
import { gainEchoes } from '../../src/modules/roster/mastery.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

type Player = Awaited<ReturnType<Game['join']>>;
const echoes = (player: Player, species: string, amount: number) => game.db.transaction((tx) => gainEchoes(tx, player.id, youngest(speciesNamed(species)).id, amount));
const look = async (player: Player, id: string): Promise<CreatureView> => (await player.call('get', `/roster/${id}`)).body;
const train = (player: Player, { id, skills }: CreatureView, nth = 0) => player.call('post', `/roster/${id}/skill`, { skillId: skills[nth]!.id });
const dust = async (player: Player) => (await player.call('get', '/player')).body.balances.dust as number;
const raised = async (player: Player, species: string, values: Parameters<Game['give']>[2]) => look(player, (await game.give(player.id, species, { level: 20, ...values })).id);

describe('training an ability', () => {
  it('takes dust, and echoes for the last two ranks, exactly as the card says', async () => {
    const p = await game.join();
    await game.stock(p.id, { dust: 800 });
    await echoes(p, 'Brinepup', 4);
    let creature = await raised(p, 'Brinepup', {});
    expect(creature.skills[0]!.rungs.map(({ rank, reached }) => [rank, reached])).toEqual([[3, false], [5, false]]);
    const spent: number[][] = [];
    for (let rank = 2; rank <= 4; rank++) {
      const { next } = creature.skills[0]!;
      const answer = await train(p, creature);
      expect(answer.body.skills[0]).toMatchObject({ rank, description: expect.any(String) });
      spent.push([next!.dust, next!.echoes]);
      creature = answer.body;
    }
    expect(spent).toEqual([[40, 0], [120, 0], [240, 2]]);
    expect(creature.mastery).toMatchObject({ echoes: 2 });
    expect(creature.skills[0]!.rungs.map(({ reached }) => reached)).toEqual([true, false]);
  });
  it('takes nothing at all when the echoes are missing', async () => {
    const p = await game.join();
    await game.stock(p.id, { dust: 1000 });
    await echoes(p, 'Brinepup', 3);
    const creature = await raised(p, 'Brinepup', { roleSkillRank: 4 });
    const before = await dust(p);
    const answer = await train(p, creature);
    expect([answer.status, answer.body.error.code]).toEqual([422, 'not_enough']);
    expect(await dust(p)).toBe(before);
    expect(await look(p, creature.id)).toMatchObject({ skills: [{ rank: 4 }, {}, {}], mastery: { echoes: 3 } });
  });
  it('costs a fifth less dust once the family knows Old Tricks', async () => {
    const p = await game.join();
    await game.stock(p.id, { dust: 320 });
    await echoes(p, 'Brinepup', 5);
    const creature = await raised(p, 'Brinepup', { roleSkillRank: 4 });
    expect(creature.skills[0]!.next).toMatchObject({ rank: 5, dust: 320, echoes: 4 });
    const { body } = await train(p, creature);
    expect(body).toMatchObject({ mastery: { echoes: 1, rank: 2 } });
    expect(body.skills[0]).toMatchObject({ rank: 5, next: null });
  });
  it('charges once for two requests at the same time', async () => {
    const p = await game.join();
    await game.stock(p.id, { dust: 400 });
    await echoes(p, 'Brinepup', 4);
    const creature = await raised(p, 'Brinepup', { roleSkillRank: 4 });
    const answers = await Promise.all([train(p, creature), train(p, creature)]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 422]);
    expect((await look(p, creature.id)).mastery.echoes).toBe(0);
  });
});

describe('stars and mastery in a fight', () => {
  const fight = async (player: Player, ids: string[]): Promise<BattleStep> => (await player.call('post', '/battles', { mode: 'normal', creatureIds: ids })).body;
  it('make the role passive stronger, as the card says', async () => {
    const p = await game.join();
    for (const species of ['Brinepup', 'Dewmote']) await echoes(p, species, 20);
    const team = [await raised(p, 'Brinepup', { star: 3 }), await raised(p, 'Cinderkid', { star: 5 }), await raised(p, 'Dewmote', {})];
    expect(team.map(({ starRungs }) => starRungs.filter(({ reached }) => reached).length)).toEqual([1, 3, 0]);
    const { battle } = await fight(p, team.map(({ id }) => id));
    const told = battle.units.filter(({ side }) => side === 0).map(({ passive }) => passive.description);
    expect(told).toEqual(['Takes 32.5% less damage', 'Weakness hits deal 16.5% more damage', 'Restores 6% HP at the start of its turn']);
    expect(told).toEqual(team.map(({ passive }) => passive.description));
    const [row] = await game.db.select().from(battles).where(eq(battles.id, battle.id));
    expect(row!.state.units.map(({ perks }) => perks)).toEqual([{ passive: expect.closeTo(0.3), crest: true }, { passive: 0.1, ultimate: 0.06, radiant: true }, { passive: 0.2, crest: true }, ...battle.units.slice(3).map(() => undefined)]);
  });
  it('tell what the next star opens', async () => {
    const p = await game.join();
    const creature = await raised(p, 'Brinepup', { star: 2 });
    expect(creature.starNext).toMatchObject({ star: 3, opens: { name: 'Steady' } });
    await game.db.update(creatures).set({ star: 5 }).where(eq(creatures.id, creature.id));
    expect((await look(p, creature.id)).starNext).toBeNull();
  });
});

describe('the family of a Familiar', () => {
  const family = (player: Player, id: string) => player.call('get', `/roster/${id}/family`);
  it('is told before the Almanac opens, and names only who was met', async () => {
    const p = await game.join(false);
    await echoes(p, 'Floeling', 5);
    const grown = await raised(p, 'Floemperor', {});
    expect((await family(p, grown.id)).body).toMatchObject({ root: null, mastery: { rank: 2, earned: 5, echoes: 5 } });
    await game.give(p.id, 'Floeling', {});
    expect((await family(p, grown.id)).body.root).toBe('Floeling');
  });
  it('stays between a player and their own', async () => {
    const [p, other] = [await game.join(), await game.join()];
    expect((await family(other, p.starterId)).status).toBe(404);
  });
});
