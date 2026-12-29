import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { CreatureView, GachaState, LineupsView, MillView, PlayerView, RosterPage, VisitorsPage } from '@hollowtide/contracts';
import { EVOLUTIONS } from '../../src/content/evolutions.js';
import { SPECIES } from '../../src/content/species.js';
import { STRATEGIES } from '../../src/content/strategies.js';
import { VOWS } from '../../src/content/trials.js';
import { ACCOUNTS } from '../../scripts/seed/accounts.js';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

type Player = Awaited<ReturnType<Game['join']>>;
async function account(name: string): Promise<Player> {
  const player = await game.join(false, true);
  await game.db.transaction((tx) => ACCOUNTS.find(({ username }) => username === name)!.build(tx, player.id));
  return player;
}
async function read<View>(player: Player, path: string): Promise<View> {
  const { status, body } = await player.call('get', path);
  expect(status, path).toBe(200);
  return body as View;
}
async function rosterOf(player: Player): Promise<CreatureView[]> {
  const kin: CreatureView[] = [];
  for (let page = 1; ; page++) {
    const { creatures, pageCount } = await read<RosterPage>(player, `/roster?page=${page}`);
    kin.push(...creatures);
    if (page >= pageCount) return kin;
  }
}

describe('the test accounts of docs/TEST_ACCOUNTS.md', () => {
  it('fresh starts on the shore with nobody', async () => {
    const player = await account('fresh');
    const { creatureCount, journey } = await read<PlayerView>(player, '/player');
    expect(creatureCount).toBe(0);
    expect(journey.step).not.toBeNull();
    expect((await player.call('get', '/roster/lineups')).status).toBe(403);
  });

  it('god has everybody at their peak and every door open', async () => {
    const player = await account('god');
    const roster = await rosterOf(player);
    expect(new Set(roster.map(({ species }) => species.id)).size).toBe(SPECIES.length);
    expect(new Set(roster.map(({ level, star }) => `${level} ${star}`))).toEqual(new Set(['150 5']));
    expect(roster.flatMap(({ skills }) => skills.map(({ rank }) => rank)).every((rank) => rank === 5)).toBe(true);
    expect((await read<GachaState>(player, '/gacha')).places.map(({ open }) => open)).toEqual([true, true, true]);
    expect((await read<MillView>(player, '/mill')).upgrade).toBeNull();
    expect((await read<PlayerView>(player, '/player')).journey.step).toBeNull();
  });

  it('evolve has one ready for each path, and one before each vow', async () => {
    const player = await account('evolve');
    const paths = (await Promise.all((await rosterOf(player)).map(({ id }) => read<CreatureView>(player, `/roster/${id}`)))).flatMap(({ evolutions }) => evolutions);
    const ready = new Set(paths.filter((path) => path.ready).map(({ speciesId }) => speciesId));
    expect(EVOLUTIONS.filter(({ to }) => !ready.has(to.id)).map(({ to }) => to.name)).toEqual([]);
    const waiting = paths.filter(({ ready: done, trial, needs }) => !done && trial && !trial.passed && trial.opensWith === null && needs.filter(({ met }) => !met).length === 1);
    expect(new Set(waiting.map(({ trial }) => trial!.vow.id))).toEqual(new Set(Object.keys(VOWS)));
  });

  it('summon finds a grown one, a duplicate and a stranger waiting', async () => {
    const player = await account('summon');
    const state = await read<GachaState>(player, '/gacha');
    expect(state.places.every(({ open }) => open)).toBe(true);
    const { visitors } = await read<VisitorsPage>(player, '/gacha/visitors');
    const known = new Set((await rosterOf(player)).map(({ species }) => species.id));
    expect(state).toMatchObject({ encounter: { species: { name: 'Nudibrute' } }, waiting: 2 });
    expect(Object.fromEntries(visitors.map(({ species }) => [species.name, known.has(species.id)]))).toEqual({ Nudibrute: false, Kettlewren: true, Capybarrow: false });
    expect(state.balances.draw).toBeGreaterThanOrEqual(300);
  });

  it('teams can fill all eight strategies', async () => {
    const { lineups } = await read<LineupsView>(await account('teams'), '/roster/lineups');
    expect(lineups.map(({ strategy }) => strategy).sort()).toEqual(STRATEGIES.map(({ id }) => id).sort());
    expect(new Set(lineups.map(({ members }) => members.map(({ creatureId }) => creatureId).sort().join())).size).toBeGreaterThanOrEqual(6);
  });
});
