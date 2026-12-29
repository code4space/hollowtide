import { and, eq } from 'drizzle-orm';
import { SKIPPED_FLOOR_ROUNDS, startKit, startPicks } from '../../content/tower.js';
import type { BattleStep, StartTowerBody, TowerStep } from '@hollowtide/contracts';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { towerRuns } from '../../db/schema.js';
import { conflict, notFound, rejected } from '../../http/errors.js';
import { openBattle } from '../battle/service.js';
import type { Random } from '../gacha/odds.js';
import { companions, rested } from '../journey/team.js';
import { battleSetup } from '../roster/creature.js';
import { teamAtHome } from '../roster/service.js';
import { blessed, hindered, rollOffers, takeBoon, totalOf } from './boons.js';
import { floorFoes, floorPlan, GRADES, seeded } from './floors.js';
import { currentRun, thisSeason, updateRun, type CurrentRun } from './run.js';
import { checkpointsOf, towerView } from './view.js';

export { leaderboard } from './board.js';
export { towerView } from './view.js';

type Climb = Pick<CurrentRun, 'season' | 'startFloor' | 'boons' | 'team'>;
const stepOf = async (tx: Tx, playerId: string, battle: BattleStep | null = null): Promise<TowerStep> => ({ tower: await towerView(tx, playerId), battle });

// Same picks for everyone, so restarting cannot re-roll them
function startOffers({ season, startFloor, boons, team }: Climb): string[] {
  const taken = boons.length - startKit(startFloor).length;
  return taken < startPicks(startFloor) ? rollOffers(seeded(season, 'start', startFloor, taken), { boons, team }) : [];
}

export const startTower = (db: Db, playerId: string, { creatureIds, floor }: StartTowerBody) => withPlayer(db, playerId, async (tx, player) => {
  if (await currentRun(tx, playerId)) throw conflict('run_active', 'You are already climbing the Spire');
  if (!checkpointsOf(player.towerBest).includes(floor)) throw rejected('checkpoint_not_reached', 'You have not opened that landing yet');
  await teamAtHome(tx, playerId, creatureIds);
  await tx.update(towerRuns).set({ status: 'ended' }).where(and(eq(towerRuns.playerId, playerId), eq(towerRuns.status, 'active')));
  const climb: Climb = { season: thisSeason().id, startFloor: floor, boons: startKit(floor), team: creatureIds.map(rested) };
  await tx.insert(towerRuns).values({ ...climb, playerId, floor, rounds: (floor - 1) * SKIPPED_FLOOR_ROUNDS, offers: startOffers(climb) });
  return stepOf(tx, playerId);
});

export const climb = (db: Db, random: Random, playerId: string, runId: string) => withPlayer(db, playerId, async (tx, player) => {
  const run = await loadRun(tx, playerId, runId);
  if (run.offers.length) throw conflict('boon_waiting', 'Choose a boon before you climb on');
  const party = await companions(tx, run.team);
  const standing = party.filter(({ member }) => member.health > 0).map(({ member, row }) => ({ ...battleSetup(row), health: member.health }));
  if (!standing.length) throw rejected('no_team', 'Nobody on this team can fight. Leave and start again');
  const plan = floorPlan(run.season, run.floor);
  const battle = await openBattle(tx, random, player, {
    mode: 'tower', towerRunId: run.id, grade: GRADES[plan.kind], boss: plan.rule ?? undefined, weather: plan.theme?.weather, ahead: { resolve: totalOf(run.boons, 'team').resolve },
    team: blessed(standing, run.boons, party[0]!.row.id, standing.length < party.length),
    foes: hindered(floorFoes(run.season, plan), run.boons, plan.kind),
  });
  return stepOf(tx, playerId, battle);
});

export const chooseBoon = (db: Db, playerId: string, runId: string, boonId: string) => withPlayer(db, playerId, async (tx) => {
  const run = await loadRun(tx, playerId, runId);
  if (!run.offers.includes(boonId)) throw conflict('no_boon', 'That boon is not on offer');
  const next = takeBoon(run, boonId);
  await updateRun(tx, run.id, { ...next, offers: run.floor === run.startFloor ? startOffers({ ...run, ...next }) : [] });
  return stepOf(tx, playerId);
});

export const leaveTower = (db: Db, playerId: string, runId: string) => withPlayer(db, playerId, async (tx) => {
  const run = await loadRun(tx, playerId, runId);
  if (run.inBattle) throw conflict('battle_active', 'Finish or forfeit your battle first');
  await updateRun(tx, run.id, { status: 'ended' });
  return stepOf(tx, playerId);
});

async function loadRun(tx: Tx, playerId: string, id: string): Promise<CurrentRun> {
  const [row] = await tx.select({ id: towerRuns.id }).from(towerRuns).where(and(eq(towerRuns.id, id), eq(towerRuns.playerId, playerId)));
  if (!row) throw notFound('Climb not found');
  const run = await currentRun(tx, playerId);
  if (run?.id !== id) throw conflict('run_over', 'This climb is over');
  return run;
}
