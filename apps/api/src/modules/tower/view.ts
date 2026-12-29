import { eq } from 'drizzle-orm';
import { BOSS_RULES } from '../../content/bosses.js';
import { quirkKind } from '../../content/quirks.js';
import { getSpecies, spriteOf } from '../../content/species.js';
import { BOSS_EVERY, CHECKPOINT_EVERY, ELITE_EVERY, firstClear, foundFirst, MILESTONES, startKit, startPicks } from '../../content/tower.js';
import type { ExpeditionMemberView, TowerFloorView, TowerRunView, TowerView } from '@hollowtide/contracts';
import type { Db, Tx } from '../../db/client.js';
import { players } from '../../db/schema.js';
import { combined } from '../../economy/ledger.js';
import { companions, type Companion } from '../journey/team.js';
import { seasonBest } from './board.js';
import { heldViews, offerViews } from './boons.js';
import { floorPlan } from './floors.js';
import { currentRun, thisSeason, type CurrentRun } from './run.js';

export const checkpointsOf = (best: number): number[] => Array.from({ length: Math.floor(best / CHECKPOINT_EVERY) + 1 }, (_, i) => i * CHECKPOINT_EVERY + 1);

function floorView(season: string, floor: number, best: number): TowerFloorView {
  const { kind, level, species, rule, theme, quirks } = floorPlan(season, floor);
  return {
    floor, kind, level, theme: theme && { name: theme.name, text: theme.text }, foes: { count: species.length, elements: [...new Set(species.flatMap(({ elements }) => elements))], ...(quirks.length && { quirks: quirks.map(quirkKind) }) },
    bossRule: rule && { name: BOSS_RULES[rule].name, text: BOSS_RULES[rule].describe(1) },
    firstReward: floor > best ? combined(firstClear(floor, kind), foundFirst(kind)) : null,
  };
}
function memberView({ member, row }: Companion): ExpeditionMemberView {
  const species = getSpecies(row.speciesId);
  return {
    creatureId: row.id, name: species.name, sprite: spriteOf(species), element: species.elements[0]!, role: species.role, level: row.level,
    health: Math.ceil(member.health * 100),
  };
}
const picksLeft = ({ floor, startFloor, boons, offers }: CurrentRun) =>
  (floor === startFloor ? startPicks(startFloor) - (boons.length - startKit(startFloor).length) : Number(offers.length > 0));
const runView = (run: CurrentRun, team: Companion[], best: number): TowerRunView => {
  const { id, season, floor, rounds, inBattle, boons, offers } = run;
  return {
    id, floor, rounds, inBattle, team: team.map(memberView), boons: heldViews(boons), offers: offerViews(offers, boons), picksLeft: picksLeft(run),
    next: floorView(season, floor, best),
  };
};

export async function towerView(db: Db | Tx, playerId: string): Promise<TowerView> {
  const season = thisSeason();
  const [player] = await db.select({ best: players.towerBest }).from(players).where(eq(players.id, playerId));
  const best = player?.best ?? 0;
  const run = await currentRun(db, playerId);
  const checkpoints = checkpointsOf(best);
  return {
    season, best, seasonBest: await seasonBest(db, playerId, season.id), checkpoints, doors: checkpoints.map((floor) => floorView(season.id, floor, best)), eliteEvery: ELITE_EVERY, bossEvery: BOSS_EVERY,
    milestones: MILESTONES.map(({ floor, reward }) => ({ floor, reward, reached: best >= floor })),
    run: run && runView(run, await companions(db, run.team), best),
  };
}
