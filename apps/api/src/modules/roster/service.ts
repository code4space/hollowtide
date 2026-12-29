import { randomInt } from 'node:crypto';
import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import type { z } from 'zod';
import type { CreatureView, DuplicateView, EvolveResult, RosterPage, RosterSort, ScoutView, SuggestionView } from '@hollowtide/contracts';
import type { rosterQuerySchema, scoutQuerySchema, suggestQuerySchema } from '../../contracts/schemas.js';
import { DUPLICATE_DUST, DUPLICATE_STAR_LIMIT, duplicateShards, skillUpgradeCost, starUpCost, TEAM_SIZE } from '../../content/economy.js';
import { ELEMENTS } from '../../content/elements.js';
import { MAX_SKILL_RANK, SIGNATURE_LEVEL } from '../../content/skills.js';
import { pathsOf } from '../../content/evolutions.js';
import { ECHOES, masteryGifts, masteryRank, masteryView } from '../../content/mastery.js';
import { getSpecies, youngest } from '../../content/species.js';
import { answersTo } from '../../content/talents.js';
import { TEMPERAMENT_IDS } from '../../content/temperaments.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { creatures, expeditions, players, type CreatureRow } from '../../db/schema.js';
import { grantReward, spend, spendAll } from '../../economy/ledger.js';
import { MAX_STAR } from '../../engine/stats.js';
import { notFound, rejected } from '../../http/errors.js';
import { knowledgeKey, count, kinKey, raiseTo, seenKey } from '../journal/counters.js';
import { loadAway, requireHome } from '../mill/away.js';
import { isClimbing } from '../tower/run.js';
import { creatureView, rankFieldOf } from './creature.js';
import { echoesOf, familyOf, isPrice, loadDeeds, missingFrom, priceOf, stepsOf, stepText } from './evolution.js';
import { gainEchoes, loadMarks, spendEchoes } from './mastery.js';
import { fittingIds, isStrong, preview, scouted, scoutLooks, suggestTeam } from './scout.js';

const PAGE_SIZE = 40;
const owned = (playerId: string) => and(eq(creatures.playerId, playerId), isNull(creatures.exiledAt));

const comparators: Record<RosterSort, (a: CreatureView, b: CreatureView) => number> = {
  newest: () => 0,
  power: (a, b) => b.power - a.power,
  level: (a, b) => b.level - a.level || b.power - a.power,
  tier: (a, b) => b.species.tier - a.species.tier || b.power - a.power,
  element: (a, b) => ELEMENTS.indexOf(a.species.elements[0]!) - ELEMENTS.indexOf(b.species.elements[0]!) || b.species.tier - a.species.tier || b.power - a.power,
  affinity: (a, b) => b.bond.affinity - a.bond.affinity || b.power - a.power,
  name: (a, b) => a.species.name.localeCompare(b.species.name),
};

export async function listRoster(db: Db, playerId: string, query: z.output<typeof rosterQuerySchema>): Promise<RosterPage> {
  const rows = await db.select().from(creatures).where(and(owned(playerId), query.ids && inArray(creatures.id, query.ids))).orderBy(desc(creatures.caughtAt), creatures.id);
  const deeds = await loadDeeds(db, playerId);
  const suits = await suitedTo(db, playerId, query, rows);
  const search = query.search?.toLowerCase();
  const isNamed = ({ species }: CreatureView) => !search || species.name.toLowerCase().includes(search);
  const matches = rows.map((row) => creatureView(row, deeds)).filter((creature) =>
    (!query.ready || creature.evolutions.some(({ ready }) => ready))
    && (!query.role || creature.species.role === query.role)
    && (!query.element || creature.species.elements.some((element) => element === query.element))
    && (!query.tier || creature.species.tier === query.tier)
    && (!query.talent || creature.talents.includes(query.talent))
    && (isNamed(creature) || answersTo(getSpecies(creature.species.id), search!))
    && suits(creature.id))
    .sort(comparators[query.sort]);
  if (query.way === 'up') matches.reverse();
  // A name says more than what somebody does
  const ordered = search ? [...matches.filter(isNamed), ...matches.filter((creature) => !isNamed(creature))] : matches;
  const pageCount = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE));
  const page = Math.min(query.page, pageCount);
  return { creatures: ordered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: ordered.length, page, pageCount };
}

type Suited = Pick<z.output<typeof rosterQuerySchema>, 'strong' | 'fits' | 'team' | 'foes' | 'rule'>;
// Who does well against the coming foes, or beside the team
async function suitedTo(db: Db, playerId: string, { strong, fits, team = [], foes, rule }: Suited, rows: CreatureRow[]): Promise<(id: string) => boolean> {
  if (!strong && !fits) return () => true;
  const roster = rows.map((row) => scouted(row, rule));
  const fitting = fits && fittingIds({ team: (await ownedTeam(db, playerId, team)).map((row) => scouted(row, rule)), roster, foes, rule });
  const hitting = strong && new Set(roster.filter((each) => isStrong(each, foes)).map(({ id }) => id));
  // Whoever is in it already stays in sight
  return (id) => (!fitting || fitting.has(id) || team.includes(id)) && (!hitting || hitting.has(id));
}

export async function scout(db: Db, playerId: string, { team, looks, foes, rule, level }: z.output<typeof scoutQuerySchema>): Promise<ScoutView> {
  const rows = await db.select().from(creatures).where(owned(playerId));
  const roster = rows.map((row) => scouted(row, rule));
  const members = (await ownedTeam(db, playerId, team)).map((row) => roster.find(({ id }) => id === row.id)!);
  const asked = looks.flatMap((id) => roster.find((each) => each.id === id) ?? []);
  return { team: preview(members, foes, { level: rule ? undefined : level, roster }), looks: scoutLooks(asked, { team: members, roster, foes, rule }) };
}

export async function suggest(db: Db, playerId: string, { foes, rule, without }: z.output<typeof suggestQuerySchema>): Promise<SuggestionView> {
  const rows = await db.select().from(creatures).where(owned(playerId));
  const away = await loadAway(db, playerId);
  return suggestTeam({ roster: rows.filter(({ id }) => !without.includes(id) && !away.has(id)).map((row) => scouted(row, rule)), foes, rule });
}

export async function ownedCreature(db: Db | Tx, playerId: string, id: string): Promise<CreatureRow> {
  const [row] = await db.select().from(creatures).where(and(owned(playerId), eq(creatures.id, id)));
  if (!row) throw notFound('That creature is not in your collection');
  return row;
}

// Whoever fights with the player first, then whoever is closest
export async function bondedCrew(db: Db | Tx, playerId: string, room: number): Promise<CreatureView[]> {
  const rows = await db.select().from(creatures).where(owned(playerId)).orderBy(desc(creatures.affinity), desc(creatures.caughtAt), creatures.id);
  const [player] = await db.select({ loadout: players.loadout }).from(players).where(eq(players.id, playerId));
  const team = player!.loadout.flatMap((id) => rows.filter((row) => row.id === id));
  const deeds = await loadDeeds(db, playerId);
  return [...new Set([...team, ...rows])].slice(0, room).map((row) => creatureView(row, deeds));
}

export const viewOf = async (db: Db | Tx, row: CreatureRow) => creatureView(row, await loadDeeds(db, row.playerId));
export const readCreature = async (db: Db, playerId: string, id: string): Promise<CreatureView> => viewOf(db, await ownedCreature(db, playerId, id));

export async function ownedTeam(db: Db | Tx, playerId: string, ids: string[]): Promise<CreatureRow[]> {
  if (!ids.length) return [];
  const rows = await db.select().from(creatures).where(and(owned(playerId), inArray(creatures.id, ids)));
  const team = ids.map((id) => rows.find((row) => row.id === id));
  if (team.some((row) => !row)) throw notFound('A chosen creature is not in your collection');
  if (new Set(team.map((row) => row!.speciesId)).size !== ids.length) throw rejected('duplicate_species', 'A team cannot hold two of the same species');
  return team as CreatureRow[];
}

// For everything that needs them here
export async function teamAtHome(db: Db | Tx, playerId: string, ids: string[]): Promise<CreatureRow[]> {
  const team = await ownedTeam(db, playerId, ids);
  await requireHome(db, playerId, team);
  return team;
}

// New kinds only, so a team never holds two alike
async function joinTeam(tx: Tx, playerId: string, id: string) {
  const [player] = await tx.select({ loadout: players.loadout }).from(players).where(eq(players.id, playerId));
  if (player!.loadout.length < TEAM_SIZE) await tx.update(players).set({ loadout: [...player!.loadout, id] }).where(eq(players.id, playerId));
}

export interface Added { creature: CreatureRow; duplicate: DuplicateView | null }
export async function addCreature(tx: Tx, playerId: string, speciesId: number, key: string): Promise<Added> {
  await count(tx, playerId, { [kinKey(speciesId)]: 1 });
  const [existing] = await tx.select().from(creatures).where(and(owned(playerId), eq(creatures.speciesId, speciesId))).orderBy(desc(creatures.star), desc(creatures.level)).limit(1);
  if (!existing) {
    const temperament = TEMPERAMENT_IDS[randomInt(TEMPERAMENT_IDS.length)]!;
    const [created] = await tx.insert(creatures).values({ playerId, speciesId, temperament }).returning();
    await joinTeam(tx, playerId, created!.id);
    return { creature: created!, duplicate: null };
  }
  const starGained = existing.star < DUPLICATE_STAR_LIMIT;
  const shards = starGained ? 0 : duplicateShards(getSpecies(speciesId).tier);
  await grantReward(tx, playerId, { dust: DUPLICATE_DUST, shard: shards }, 'duplicate', key);
  await count(tx, playerId, { starsGained: starGained ? 1 : 0 });
  const family = youngest(getSpecies(speciesId)).id;
  const before = masteryRank((await loadMarks(tx, playerId))(family));
  const marks = await gainEchoes(tx, playerId, family, ECHOES.duplicate);
  const rankUp = masteryRank(marks) > before ? masteryGifts(marks).findLast(({ reached }) => reached) ?? null : null;
  return {
    creature: starGained ? await update(tx, existing.id, { star: existing.star + 1 }) : existing,
    duplicate: { starGained, shards, dust: DUPLICATE_DUST, echoes: ECHOES.duplicate, mastery: masteryView(family, marks), rankUp },
  };
}

async function update(tx: Tx, id: string, values: Partial<CreatureRow>): Promise<CreatureRow> {
  const [row] = await tx.update(creatures).set(values).where(eq(creatures.id, id)).returning();
  return row!;
}

// A new role would refill its used items
export async function isTravelling(tx: Tx, playerId: string, id: string): Promise<boolean> {
  const [expedition] = await tx.select().from(expeditions).where(and(eq(expeditions.playerId, playerId), eq(expeditions.status, 'active')));
  return expedition?.team.some((member) => member.creatureId === id) ?? false;
}

// A team never holds two alike
async function leaveTwin(tx: Tx, playerId: string, id: string, speciesId: number) {
  const [player] = await tx.select({ loadout: players.loadout }).from(players).where(eq(players.id, playerId));
  const others = player!.loadout.filter((member) => member !== id);
  if (others.length === player!.loadout.length || !others.length) return;
  const twins = await tx.select({ id: creatures.id }).from(creatures).where(and(inArray(creatures.id, others), eq(creatures.speciesId, speciesId)));
  if (twins.length) await tx.update(players).set({ loadout: others }).where(eq(players.id, playerId));
}

export const evolve = (db: Db, playerId: string, id: string, targetSpeciesId: number): Promise<EvolveResult> => withPlayer(db, playerId, async (tx) => {
  const row = await ownedCreature(tx, playerId, id);
  const species = getSpecies(row.speciesId);
  const path = pathsOf(species.id).find(({ to }) => to.id === targetSpeciesId);
  if (!path) throw rejected('invalid_evolution', `${species.name} cannot evolve into that`);
  if (await isTravelling(tx, playerId, id)) throw rejected('on_expedition', `${species.name} is on an expedition and can evolve when it returns`);
  if (await isClimbing(tx, playerId, id)) throw rejected('on_climb', `${species.name} is climbing the Spire and can evolve when it comes down`);
  await requireHome(tx, playerId, [row]);
  const before = await loadDeeds(tx, playerId);
  const steps = stepsOf(path, row, before);
  const missing = missingFrom(steps);
  if (missing && isPrice(missing)) throw rejected('not_enough', `You need ${stepText(missing)}`);
  if (missing) throw rejected('not_ready', `${species.name} is not ready. ${stepText(missing)}`);
  await spendAll(tx, playerId, priceOf(steps), 'evolve', `evolve:${id}:${targetSpeciesId}`);
  await spendEchoes(tx, playerId, familyOf(row), echoesOf(steps));
  await gainEchoes(tx, playerId, familyOf(row), ECHOES.raised);
  await count(tx, playerId, { evolved: 1, raised: path.to.evolvesTo.length ? 0 : 1, [kinKey(targetSpeciesId)]: 1, [seenKey(targetSpeciesId)]: 1 });
  // The page of the old form stays open
  await raiseTo(tx, playerId, kinKey(species.id), 1);
  await raiseTo(tx, playerId, knowledgeKey(species.id), before.knowledge(species));
  await leaveTwin(tx, playerId, id, targetSpeciesId);
  const after = await loadDeeds(tx, playerId);
  const { species: oldForm, stats, power } = creatureView(row, before);
  return { creature: creatureView(await update(tx, id, { speciesId: targetSpeciesId, origin: 'raised' }), after), from: { species: oldForm, stats, power }, balances: after.balances };
});

export const starUp = (db: Db, playerId: string, id: string) => withPlayer(db, playerId, async (tx) => {
  const row = await ownedCreature(tx, playerId, id);
  if (row.star >= MAX_STAR) throw rejected('max_star', 'This creature already has every star');
  await spend(tx, playerId, 'shard', starUpCost(row.star), 'star_up', `star:${id}:${row.star}`);
  await count(tx, playerId, { starsGained: 1 });
  return viewOf(tx, await update(tx, id, { star: row.star + 1 }));
});

export const upgradeSkill = (db: Db, playerId: string, id: string, skillId: string) => withPlayer(db, playerId, async (tx) => {
  const row = await ownedCreature(tx, playerId, id);
  const field = rankFieldOf(getSpecies(row.speciesId), skillId);
  if (!field) throw rejected('unknown_skill', 'This creature does not know that skill');
  if (field === 'signatureSkillRank' && row.level < SIGNATURE_LEVEL) throw rejected('skill_locked', `This skill wakes at level ${SIGNATURE_LEVEL}`);
  const rank = row[field];
  if (rank >= MAX_SKILL_RANK) throw rejected('max_rank', 'This skill is already at its highest rank');
  await spend(tx, playerId, 'dust', skillUpgradeCost(rank), 'skill_up', `skill:${id}:${field}:${rank}`);
  await count(tx, playerId, { skillsRaised: 1 });
  return viewOf(tx, await update(tx, id, { [field]: rank + 1 }));
});
