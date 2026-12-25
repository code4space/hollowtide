import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { AdventureStep } from '@hollowtide/contracts';
import { ISLANDS, type IslandNode, type Outcome } from '../../src/content/islands.js';
import { expeditions, islandProgress } from '../../src/db/schema.js';
import { QUIET_HEAL } from '../../src/modules/adventure/knacks.js';
import { healthOf, islandIn, setOut, win } from './adventure-kit.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());
afterEach(() => { game.dice.next = null; });

const LEADS = { playful: 'Cinderkid', shy: 'Thimbloom', curious: 'Quarrat', sleepy: 'Dewmote', mischievous: 'Sporrow', protective: 'Brinepup', affectionate: 'Yaklet' };
// Puts the team right in front of a place, with health to lose
async function before(node: IslandNode, islandId: string, lead: string, health = 0.5) {
  const from = ISLANDS.find(({ id }) => id === islandId)!.nodes.find(({ exits }) => exits.includes(node.id))!;
  const trip = await setOut(game, islandId, null, { cleared: [from.id], revealed: [node.id] }, lead);
  const [row] = await game.db.select().from(expeditions).where(eq(expeditions.playerId, trip.p.id));
  await game.db.update(expeditions).set({ nodeId: from.id, resolved: true, team: row!.team.map((member) => ({ ...member, health })), travel: { walked: [from.id] } }).where(eq(expeditions.id, row!.id));
  return trip;
}
const places = ISLANDS.flatMap((island) => island.nodes.map((node) => ({ island, node })));
const hurts = (outcome: Outcome) => (outcome.health ?? 0) < 0 && !outcome.reward;
// An event that can go badly, and the roll that makes it so
const accident = places.flatMap(({ island, node }) => (node.choices ?? []).flatMap((choice) => {
  const at = choice.outcomes.findIndex(hurts);
  const roll = choice.outcomes.slice(0, at).reduce((sum, { chance }) => sum + chance, 0) / 100;
  return at < 0 || node.kind === 'vane' || island.id !== 'drybell' && island.id !== 'lanternmire' ? [] : [{ island, node, choice, roll, outcome: choice.outcomes[at]! }];
}))[0]!;

describe('what a lead does on the road', () => {
  const accidentWith = async (lead: string) => {
    const { move, choose } = await before(accident.node, accident.island.id, lead);
    await move(accident.node.id);
    game.dice.next = accident.roll;
    const { body } = await choose(accident.choice.id);
    return body as AdventureStep;
  };
  const lost = ({ adventure }: AdventureStep) => 50 - healthOf(adventure)[0]!;
  it('takes the worst of an accident when protective', async () => {
    const [plain, guarded] = [await accidentWith(LEADS.affectionate), await accidentWith(LEADS.protective)];
    expect(lost(plain)).toBeCloseTo(-accident.outcome.health! * 100, 0);
    expect(Math.abs(lost(guarded) - lost(plain) / 2)).toBeLessThanOrEqual(1);
    expect([plain.result!.knack, guarded.result!.knack]).toEqual([null, 'Stands in Front: it took the worst of that.']);
  });
  it('plays a bad turn again when playful, once', async () => {
    const step = await accidentWith(LEADS.playful);
    expect(step.result!.knack).toContain('Another Go');
    expect(step.adventure.expedition!.knack).toMatchObject({ nature: 'playful', spent: true });
  });
  it('rests the team at quiet places when sleepy', async () => {
    const quiet = places.find(({ island, node }) => !node.fight && !node.choices && !node.epilogue && !['camp', 'vane', 'warden'].includes(node.kind) && island.travel?.kind !== 'heat')!;
    const { move } = await before(quiet.node, quiet.island.id, LEADS.sleepy);
    const step: AdventureStep = (await move(quiet.node.id)).body;
    expect(healthOf(step.adventure)[0]).toBe(Math.ceil((0.5 + QUIET_HEAL) * 100));
    expect(step.result!.knack).toContain('Quiet Places');
  });
  it('fills its cheeks when mischievous, once for each place', async () => {
    const hoard = places.find(({ island, node }) => island.id === 'drybell' && !node.fight && !node.choices && node.first)!;
    const { p, move } = await before(hoard.node, hoard.island.id, LEADS.mischievous);
    const { result }: AdventureStep = (await move(hoard.node.id)).body;
    expect(result!.knack).toContain('Full Pockets');
    const foods = ['plum', 'kelp', 'nut', 'root', 'mint'] as const;
    expect(foods.reduce((sum, food) => sum + (result!.balances[food] ?? 0) - (hoard.node.first![food] ?? 0), 0)).toBe(1);
    expect((await p.call('get', '/player')).status).toBe(200);
  });
  it('comes up on foes unseen when shy, in the first wild fight only', async () => {
    const wild = places.find(({ island, node }) => island.id === 'drybell' && node.fight?.grade === 'wild')!;
    const guards = async (lead: string) => {
      const { step, move } = await setOut(game, 'drybell', null, {}, lead);
      const { battle, adventure }: AdventureStep = (await move(step.adventure.expedition!.moves[0]!)).body;
      return { guards: battle!.opening!.units.filter(({ side }) => side === 1).map(({ maxGuard }) => maxGuard), spent: adventure.expedition!.knack!.spent };
    };
    const [seen, unseen] = [await guards(LEADS.affectionate), await guards(LEADS.shy)];
    expect(Math.min(...unseen.guards)).toBeLessThan(Math.min(...seen.guards));
    expect(unseen.spent).toBe(true);
    expect(wild).toBeDefined();
  });
  it('sees one place further, and stops at hidden ones, when curious', async () => {
    const known = async (lead: string) => {
      const { step } = await setOut(game, 'lanternmire', null, {}, lead);
      return islandIn(step.adventure, 'lanternmire').nodes.filter(({ kind }) => kind !== 'unknown').length;
    };
    expect(await known(LEADS.curious)).toBeGreaterThan(await known(LEADS.affectionate));
    const secret = places.find(({ island, node }) => island.id === 'drybell' && node.exits.some((exit) => island.nodes.find(({ id }) => id === exit)!.hidden))!;
    const { p } = await setOut(game, 'drybell', null, {}, LEADS.curious);
    await game.db.update(expeditions).set({ nodeId: secret.node.id }).where(eq(expeditions.playerId, p.id));
    expect((await p.call('get', '/adventure')).body.expedition.knack.hint).toContain('not on the chart');
    await game.db.update(islandProgress).set({ revealed: secret.island.nodes.map(({ id }) => id), completed: true }).where(eq(islandProgress.playerId, p.id));
    expect((await p.call('get', '/adventure')).body.expedition.knack.hint).toBeNull();
  });
  it('draws the team closer when affectionate', async () => {
    const gains = async (lead: string) => {
      const { p, step, move } = await setOut(game, 'drybell', null, {}, lead);
      const next: AdventureStep = (await move(step.adventure.expedition!.moves[0]!)).body;
      return (await win(game, p, next)).battle.rewards!.creatures.map(({ affinity }) => affinity);
    };
    expect(await gains(LEADS.curious)).toEqual([3, 3]);
    expect(await gains(LEADS.affectionate)).toEqual([5, 5]);
  });
  it('still does when it falls in that fight', async () => {
    const { p, step, move } = await setOut(game, 'drybell', null, {}, LEADS.affectionate);
    const next: AdventureStep = (await move(step.adventure.expedition!.moves[0]!)).body;
    await game.rig(next.battle!.battle.id, (unit) => { if (unit.creatureId === p.starterId) Object.assign(unit, { hp: 0, fainted: true }); });
    const { battle } = await win(game, p, next);
    expect(battle.rewards!.creatures.map(({ affinity }) => affinity)).toContain(5);
  });
});
