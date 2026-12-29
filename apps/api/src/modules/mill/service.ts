import { and, eq, gt, ne } from 'drizzle-orm';
import type { ForecastQuery, MillView, MillWorkerView, ProgramView, ShiftForecast, ShiftResult, StartShiftBody } from '@hollowtide/contracts';
import { BOOK_IDS, BOOKS } from '../../content/books.js';
import { ECHOES, masteryView } from '../../content/mastery.js';
import { MILL_LEVELS, millAt, PROGRAMS, programNamed, STAY_HOME, wantedOn, type Program } from '../../content/mill.js';
import { getSpecies } from '../../content/species.js';
import { MILL_TALES } from '../../content/tales/mill.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { battles, creatures, players, shifts, type CreatureRow, type ShiftRow } from '../../db/schema.js';
import { grantReward, LABELS, readBalances, spendAll, type Amounts } from '../../economy/ledger.js';
import { conflict, notFound, rejected } from '../../http/errors.js';
import type { Random } from '../gacha/odds.js';
import { dayOf } from '../journal/calendar.js';
import { count } from '../journal/counters.js';
import { creatureView } from '../roster/creature.js';
import { familyOf, loadDeeds } from '../roster/evolution.js';
import { crewOf, teacherOf } from '../roster/learning.js';
import { gainEchoes, loadMarks, type Marks } from '../roster/mastery.js';
import { isTravelling, ownedCreature, viewOf } from '../roster/service.js';
import { isClimbing } from '../tower/run.js';
import { requireHome, type Away } from './away.js';
import { errandLoot, forecastOf, isReady, lessonAt, planned, type Colleague, type Conditions } from './shift.js';

interface Mill { level: number; crew: CreatureRow[]; active: ShiftRow[]; colleagues: Colleague[]; away: Away; marks: Marks; now: Date }
const pick = <T>(random: Random, list: T[]): T => list[Math.floor(random() * list.length)]!;
const nameOf = ({ speciesId }: Pick<CreatureRow, 'speciesId'>) => getSpecies(speciesId).name;

async function loadMill(db: Db | Tx, playerId: string): Promise<Mill> {
  const [player] = await db.select({ level: players.millLevel }).from(players).where(eq(players.id, playerId));
  const active = await db.select().from(shifts).where(and(eq(shifts.playerId, playerId), eq(shifts.status, 'active'))).orderBy(shifts.startedAt);
  const crew = await crewOf(db, playerId);
  return {
    level: player!.level, crew, active, now: new Date(), marks: await loadMarks(db, playerId),
    away: new Map(active.map(({ creatureId, endsAt }) => [creatureId, endsAt])), colleagues: await colleaguesOf(db, playerId, active),
  };
}
// Whoever shared the wheel, also those who have left since
async function colleaguesOf(db: Db | Tx, playerId: string, active: ShiftRow[]): Promise<Colleague[]> {
  const first = active.find(({ program }) => program === 'wheel');
  if (!first) return [];
  const rows = await db.select({ shift: shifts, speciesId: creatures.speciesId }).from(shifts).innerJoin(creatures, eq(creatures.id, shifts.creatureId))
    .where(and(eq(shifts.playerId, playerId), eq(shifts.program, 'wheel'), gt(shifts.endsAt, first.startedAt)));
  return rows.map(({ shift, speciesId }) => ({ ...shift, speciesId }));
}
const conditionsFor = ({ level, crew, away, marks, colleagues }: Mill, worker: CreatureRow): Conditions =>
  ({ millLevel: level, ceiling: teacherOf(crew, away, worker.id)?.level ?? 0, marks: marks(familyOf(worker)), colleagues });

const lockOf = ({ from }: Program, level: number) => (level < from ? `Bring the mill to level ${from}` : null);
const programView = (program: Program, { level, now }: Mill): ProgramView => {
  const { id, name, text, hours } = program;
  const opensWith = lockOf(program, level);
  return { id, name, text, hours, open: opensWith === null, opensWith, wanted: id === 'errands' ? wantedOn(dayOf(now).index) : null };
};
function upgradeOf(level: number): MillView['upgrade'] {
  const next = MILL_LEVELS[level];
  return next ? { level: level + 1, cost: next.cost, brings: next.brings } : null;
}

export async function millView(db: Db | Tx, playerId: string): Promise<MillView> {
  const mill = await loadMill(db, playerId);
  const deeds = await loadDeeds(db, playerId);
  const teacher = teacherOf(mill.crew, mill.away);
  const workerView = (shift: ShiftRow): MillWorkerView[] => {
    const row = mill.crew.find(({ id }) => id === shift.creatureId);
    if (!row) return [];
    const { id, program, hours, startedAt, endsAt } = shift;
    const conditions = conditionsFor(mill, row);
    return [{
      id, creature: creatureView(row, deeds), program, hours, startedAt: startedAt.toISOString(), endsAt: endsAt.toISOString(), ready: isReady(shift, mill.now),
      forecast: forecastOf(shift, row, conditions), soFar: lessonAt(shift, row, conditions, mill.now).gained,
    }];
  };
  return {
    level: mill.level, places: millAt(mill.level).places, workers: mill.active.flatMap(workerView), programs: PROGRAMS.map((program) => programView(program, mill)),
    ceiling: { level: teacher?.level ?? 0, name: teacher && nameOf(teacher) }, upgrade: upgradeOf(mill.level),
    books: BOOK_IDS.map((id) => ({ id, name: BOOKS[id].name, text: BOOKS[id].text, exp: BOOKS[id].exp, owned: deeds.balances[id] })),
  };
}

export async function forecast(db: Db, playerId: string, { creatureId, program }: ForecastQuery): Promise<ShiftForecast[]> {
  const row = await ownedCreature(db, playerId, creatureId);
  const mill = await loadMill(db, playerId);
  return programNamed(program).hours.map((hours) => forecastOf(planned(row.id, program, hours, mill.level, mill.now), row, conditionsFor(mill, row)));
}

async function requireFree(tx: Tx, playerId: string, row: CreatureRow) {
  const name = nameOf(row);
  await requireHome(tx, playerId, [row]);
  if (await isTravelling(tx, playerId, row.id)) throw rejected('on_expedition', `${name} is on an expedition and can start when it returns`);
  if (await isClimbing(tx, playerId, row.id)) throw rejected('on_climb', `${name} is climbing the Spire and can start when it comes down`);
  const [battle] = await tx.select({ state: battles.state }).from(battles).where(and(eq(battles.playerId, playerId), eq(battles.status, 'active'), ne(battles.mode, 'practice')));
  if (battle?.state.units.some(({ creatureId }) => creatureId === row.id)) throw rejected('in_battle', `${name} is in the middle of a fight`);
}
function requireProgram({ program, hours }: StartShiftBody, { level, active, crew, away }: Mill) {
  const found = programNamed(program);
  const lock = lockOf(found, level);
  if (lock) throw rejected('program_locked', `${found.name} is not running yet. ${lock}`);
  if (!found.hours.includes(hours)) throw rejected('wrong_hours', 'The mill does not run for that long');
  if (active.length >= millAt(level).places) throw rejected('mill_full', 'Every place at the wheel is taken');
  if (crew.length - away.size <= STAY_HOME) throw rejected('nobody_left', `Somebody has to stay with you. Keep ${STAY_HOME} at home`);
}
// Whoever leaves gives up its place in the team
async function leaveTeam(tx: Tx, playerId: string, { crew, away }: Mill, id: string) {
  const [player] = await tx.select({ loadout: players.loadout }).from(players).where(eq(players.id, playerId));
  if (!player!.loadout.includes(id)) return;
  const others = player!.loadout.filter((member) => member !== id);
  const stand = teacherOf(crew, away, id)!;
  await tx.update(players).set({ loadout: others.length ? others : [stand.id] }).where(eq(players.id, playerId));
}

export const startShift = (db: Db, playerId: string, body: StartShiftBody): Promise<MillView> => withPlayer(db, playerId, async (tx) => {
  const row = await ownedCreature(tx, playerId, body.creatureId);
  await requireFree(tx, playerId, row);
  const mill = await loadMill(tx, playerId);
  requireProgram(body, mill);
  await leaveTeam(tx, playerId, mill, row.id);
  await tx.insert(shifts).values({ playerId, ...planned(row.id, body.program, body.hours, mill.level, mill.now) });
  return millView(tx, playerId);
});

// Only a whole shift brings something home
async function payShift(tx: Tx, shift: ShiftRow, row: CreatureRow, random: Random): Promise<{ balances: Amounts; echoes: number }> {
  const balances = shift.program === 'errands' ? errandLoot(shift, row, random) : {};
  await grantReward(tx, shift.playerId, balances, 'mill', `mill:${shift.id}`);
  await count(tx, shift.playerId, { millShifts: 1 });
  return { balances, echoes: shift.program === 'songs' ? ECHOES.songs : 0 };
}

// Waits for the player as long as it takes, or comes at once
export const callHome = (db: Db, random: Random, playerId: string, shiftId: string): Promise<ShiftResult> => withPlayer(db, playerId, async (tx) => {
  const mill = await loadMill(tx, playerId);
  const shift = mill.active.find(({ id }) => id === shiftId);
  const row = mill.crew.find(({ id }) => id === shift?.creatureId);
  if (!shift || !row) throw notFound('Nobody is working there');
  const done = isReady(shift, mill.now);
  const { level, exp, gained } = lessonAt(shift, row, conditionsFor(mill, row), mill.now);
  const [grown] = await tx.update(creatures).set({ level, exp }).where(eq(creatures.id, row.id)).returning();
  await tx.update(shifts).set({ status: done ? 'done' : 'called', ...(!done && { endsAt: mill.now }) }).where(eq(shifts.id, shiftId));
  const { balances, echoes } = done ? await payShift(tx, shift, row, random) : { balances: {}, echoes: 0 };
  const family = familyOf(row);
  const marks = echoes ? await gainEchoes(tx, playerId, family, echoes) : null;
  return {
    mill: await millView(tx, playerId), creature: await viewOf(tx, grown!), levelBefore: row.level, expGained: gained, balances, echoes,
    mastery: marks && masteryView(family, marks), early: !done, text: pick(random, MILL_TALES[shift.program][done ? 'done' : 'early']),
  };
});

export const upgradeMill = (db: Db, playerId: string): Promise<MillView> => withPlayer(db, playerId, async (tx, player) => {
  const next = MILL_LEVELS[player.millLevel];
  if (!next) throw conflict('mill_done', 'There is nothing left to mend');
  const owned = await readBalances(tx, playerId);
  const short = (Object.keys(next.cost) as (keyof Amounts)[]).find((resource) => owned[resource] < next.cost[resource]!);
  if (short) throw rejected('not_enough', `You need ${next.cost[short]} ${LABELS[short]}`);
  await spendAll(tx, playerId, Object.fromEntries(Object.entries(next.cost).map(([resource, amount]) => [resource, -amount])), 'mill', `mill-level:${player.millLevel + 1}`);
  await tx.update(players).set({ millLevel: player.millLevel + 1 }).where(eq(players.id, playerId));
  return millView(tx, playerId);
});
