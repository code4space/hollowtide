import { randomInt } from 'node:crypto';
import { and, count as countRows, eq, isNull } from 'drizzle-orm';
import type { Deed, EditFamiliarBody, FamiliarLine, FamiliarShape, FamiliarsQuery, GiveFamiliarBody, Paged } from '@hollowtide/contracts/admin';
import { RANKS, rankOf } from '../../content/affinity.js';
import { familyOf, findSpecies, getSpecies, isGreatBeast, spriteOf, type Species } from '../../content/species.js';
import { TEMPERAMENT_IDS, TEMPERAMENTS } from '../../content/temperaments.js';
import type { Db, Tx } from '../../db/client.js';
import { creatures, players, type CreatureRow, type PlayerRow } from '../../db/schema.js';
import { creatureStats, levelCap, powerRating } from '../../engine/stats.js';
import { notFound, rejected } from '../../http/errors.js';
import { count, kinKey, seenKey } from '../journal/counters.js';
import { addCreature } from '../roster/join.js';
import { act, changed, noPlayer, requireChange, type Office } from './act.js';
import { PAGE_SIZE, type Acting } from './audit.js';
import { whereabouts, type Whereabouts } from './whereabouts.js';

export function familiarLine(row: CreatureRow, loadout: string[], where: Whereabouts): FamiliarLine {
  const species = getSpecies(row.speciesId);
  const { name, tier, role, elements } = species;
  return {
    id: row.id, speciesId: row.speciesId, name, sprite: spriteOf(species), tier, role, elements, level: row.level, exp: row.exp, star: row.star,
    ranks: { role: row.roleSkillRank, element: row.elementSkillRank, signature: row.signatureSkillRank },
    affinity: row.affinity, bond: RANKS[rankOf(row.affinity)]!.name, power: powerRating(creatureStats(species, row.level, row.star, row.temperament)),
    temperament: TEMPERAMENTS[row.temperament].name, grown: row.origin === 'grown', caughtAt: row.caughtAt.toISOString(), removedAt: row.exiledAt?.toISOString() ?? null,
    inTeam: loadout.includes(row.id), busy: where.of(row.id),
  };
}

const orders: Record<FamiliarsQuery['sort'], (a: FamiliarLine, b: FamiliarLine) => number> = {
  power: (a, b) => b.power - a.power, level: (a, b) => b.level - a.level || b.power - a.power, tier: (a, b) => b.tier - a.tier || b.power - a.power,
  name: (a, b) => a.name.localeCompare(b.name), newest: (a, b) => b.caughtAt.localeCompare(a.caughtAt),
};
export async function readFamiliars(db: Db, playerId: string, { page: asked, search, removed = false, sort }: FamiliarsQuery): Promise<Paged<FamiliarLine>> {
  const [player] = await db.select({ loadout: players.loadout }).from(players).where(eq(players.id, playerId));
  if (!player) throw noPlayer();
  const [rows, where] = await Promise.all([db.select().from(creatures).where(eq(creatures.playerId, playerId)), whereabouts(db, playerId)]);
  const wanted = search?.toLowerCase();
  const lines = rows.filter(({ exiledAt }) => (exiledAt !== null) === removed).map((row) => familiarLine(row, player.loadout, where))
    .filter(({ name, id }) => !wanted || name.toLowerCase().includes(wanted) || id === wanted).sort(orders[sort]);
  const pageCount = Math.max(1, Math.ceil(lines.length / PAGE_SIZE));
  const page = Math.min(asked, pageCount);
  return { rows: lines.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: lines.length, page, pageCount };
}

function requireFamiliar(speciesId: number): Species {
  const species = findSpecies(speciesId);
  if (!species || isGreatBeast(species)) throw rejected('unknown_species', 'Nobody can own that one');
  return species;
}
const valuesOf = ({ level, star, ranks, affinity }: FamiliarShape) => {
  if (level > levelCap(star)) throw rejected('level_cap', `Level ${level} needs ${Math.ceil(level / levelCap(1))} stars`);
  return { level, star, roleSkillRank: ranks.role, elementSkillRank: ranks.element, signatureSkillRank: ranks.signature, affinity };
};

async function ownCreature(tx: Tx, playerId: string, id: string): Promise<CreatureRow> {
  const [row] = await tx.select().from(creatures).where(and(eq(creatures.playerId, playerId), eq(creatures.id, id)));
  if (!row) throw notFound('That Familiar does not belong to this player');
  return row;
}

export const giveFamiliar = (office: Office, admin: Acting, playerId: string, body: GiveFamiliarBody) => act(office, admin, playerId, body, 'familiar.give', async (tx, player) => {
  const species = requireFamiliar(body.speciesId);
  // Anybody earlier would skip the first lessons
  if (!player.starterTaken) throw rejected('no_partner', `${player.username} has not chosen a first partner yet`);
  const [before] = await tx.select({ value: countRows() }).from(creatures).where(and(eq(creatures.playerId, playerId), eq(creatures.speciesId, species.id), isNull(creatures.exiledAt)));
  const stars = async () => Math.max(0, ...(await tx.select({ star: creatures.star }).from(creatures).where(and(eq(creatures.playerId, playerId), eq(creatures.speciesId, species.id), isNull(creatures.exiledAt)))).map(({ star }) => star));
  const starBefore = await stars();
  const many = body.count > 1 ? `${body.count} times ${species.name}` : species.name;
  if (body.as === 'separate') {
    const shape = body.shape && valuesOf(body.shape);
    const rows = Array.from({ length: body.count }, () => ({ playerId, speciesId: species.id, temperament: TEMPERAMENT_IDS[randomInt(TEMPERAMENT_IDS.length)]!, ...shape }));
    await tx.insert(creatures).values(rows);
    await count(tx, playerId, { [kinKey(species.id)]: body.count, [seenKey(species.id)]: 1 });
  } else {
    // The same road as a catch: stars first, then shards, always echoes
    for (let i = 0; i < body.count; i++) await addCreature(tx, playerId, species.id, `office:${body.requestId}:${i}`);
  }
  const [after] = await tx.select({ value: countRows() }).from(creatures).where(and(eq(creatures.playerId, playerId), eq(creatures.speciesId, species.id), isNull(creatures.exiledAt)));
  return {
    summary: `Gave ${many}${body.as === 'separate' ? '' : before!.value ? ' as a duplicate' : ''}${body.as === 'separate' && body.shape ? ` at level ${body.shape.level}` : ''}`,
    changes: changed([[`${species.name} owned`, before!.value, after!.value], [`${species.name} stars`, starBefore, await stars()]]),
    news: body.as === 'duplicate' && before!.value ? `${species.name} has learned from another of its kind` : `${species.name} has come to stay with you`,
  };
});

export const editFamiliar = (office: Office, admin: Acting, playerId: string, id: string, body: EditFamiliarBody) => act(office, admin, playerId, body, 'familiar.edit', async (tx, player) => {
  const row = await ownCreature(tx, playerId, id);
  const [from, to] = [getSpecies(row.speciesId), requireFamiliar(body.speciesId)];
  if (!familyOf(from).includes(to)) throw rejected('other_family', `${from.name} can never become ${to.name}`);
  const busy = (await whereabouts(tx, playerId)).of(id);
  if (from !== to && busy) throw rejected('busy', `${from.name} is ${busy}. Its form can change when it is back`);
  const values = valuesOf(body);
  const changes = requireChange(changed([
    ['Form', from.name, to.name], ['Level', row.level, body.level], ['Stars', row.star, body.star], ['Role skill rank', row.roleSkillRank, body.ranks.role],
    ['Element skill rank', row.elementSkillRank, body.ranks.element], ['Signature rank', row.signatureSkillRank, body.ranks.signature], ['Affinity', row.affinity, body.affinity],
  ]));
  await tx.update(creatures).set({ ...values, speciesId: to.id, ...(row.level === body.level ? {} : { exp: 0 }) }).where(eq(creatures.id, id));
  if (from !== to) {
    await count(tx, playerId, { [kinKey(to.id)]: 1, [seenKey(to.id)]: 1 });
    await leaveTwins(tx, player, id, to.id);
  }
  return { summary: from === to ? `Changed ${from.name}` : `Changed ${from.name} into ${to.name}`, changes, news: from === to ? undefined : `${from.name} is ${to.name} now` };
});

// A team never holds two alike
async function leaveTwins(tx: Tx, player: PlayerRow, id: string, speciesId: number) {
  if (!player.loadout.includes(id)) return;
  const mates = await tx.select({ id: creatures.id, speciesId: creatures.speciesId }).from(creatures).where(eq(creatures.playerId, player.id));
  const twins = new Set(mates.filter((mate) => mate.speciesId === speciesId && mate.id !== id).map((mate) => mate.id));
  await tx.update(players).set({ loadout: player.loadout.filter((member) => !twins.has(member)) }).where(eq(players.id, player.id));
}

export const removeFamiliar = (office: Office, admin: Acting, playerId: string, id: string, body: Deed) => act(office, admin, playerId, body, 'familiar.remove', async (tx, player) => {
  const row = await ownCreature(tx, playerId, id);
  const { name } = getSpecies(row.speciesId);
  if (row.exiledAt) throw rejected('already_gone', `${name} was already taken away`);
  const busy = (await whereabouts(tx, playerId)).of(id);
  if (busy) throw rejected('busy', `${name} is ${busy}. Try again when it is back`);
  const [owned] = await tx.select({ value: countRows() }).from(creatures).where(and(eq(creatures.playerId, playerId), isNull(creatures.exiledAt)));
  if (owned!.value <= 1) throw rejected('last_one', 'Nobody can play without a Familiar. Reset the player instead');
  await tx.update(creatures).set({ exiledAt: new Date() }).where(eq(creatures.id, id));
  await tx.update(players).set({ loadout: player.loadout.filter((member) => member !== id) }).where(eq(players.id, playerId));
  return { summary: `Took ${name} away, level ${row.level} with ${row.star} stars`, changes: changed([['Familiars', owned!.value, owned!.value - 1]]) };
});

// Also brings back whoever was lost at High Stakes
export const returnFamiliar = (office: Office, admin: Acting, playerId: string, id: string, body: Deed) => act(office, admin, playerId, body, 'familiar.return', async (tx) => {
  const row = await ownCreature(tx, playerId, id);
  const { name } = getSpecies(row.speciesId);
  if (!row.exiledAt) throw rejected('already_home', `${name} is not away`);
  await tx.update(creatures).set({ exiledAt: null }).where(eq(creatures.id, id));
  return { summary: `Brought ${name} back, level ${row.level} with ${row.star} stars`, news: `${name} has found its way back to you` };
});
