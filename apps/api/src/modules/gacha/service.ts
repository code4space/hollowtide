import { and, desc, eq, sql } from 'drizzle-orm';
import type { ApproachBody, Charm, DrawBody, GachaState, OfferBody, OfferResult } from '@hollowtide/contracts';
import { BAIT, ESCAPE_COMFORT, favouredOn, KINDS_NEEDED, LURES, NEWCOMER, RARE_GUARANTEE, RARE_TIER, TIERS } from '../../content/capture.js';
import { natureOf } from '../../content/companions.js';
import { getSpecies, speciesView } from '../../content/species.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { encounters, players, trails, type EncounterRow, type PlayerRow } from '../../db/schema.js';
import { grantReward, readBalances, spend } from '../../economy/ledger.js';
import { conflict, rejected, unauthorized } from '../../http/errors.js';
import { dayOf } from '../journal/calendar.js';
import { count, seenKey } from '../journal/counters.js';
import { loadSnapshot } from '../journal/snapshot.js';
import { addCreature, viewOf } from '../roster/service.js';
import { completed, drawApproach, judgeTouches, mendedOf, qualityOf, steadyTouches } from './approach.js';
import { attemptsOf, guestsOf, guestView, meetingWith, meetOf } from './guests.js';
import { accepts, chanceOfTiers, offerChance, openTiers, RARE_TIERS, rollEncounter, tierShares, type Random } from './odds.js';

export { visitorsPage } from './visitors.js';

const movedOn = () => conflict('encounter_changed', 'This encounter has already moved on');
const kindsOf = async (db: Db | Tx, playerId: string) => (await loadSnapshot(db, playerId)).facts.kin.length;
const trailsOf = (db: Db | Tx, playerId: string) => db.select().from(trails).where(eq(trails.playerId, playerId)).orderBy(desc(trails.escapes), trails.speciesId);

function standingOf(kinds: number): GachaState['standing'] {
  const next = TIERS.find((tier) => KINDS_NEEDED[tier] > kinds);
  return { kinds, tier: openTiers(kinds).at(-1)!, next: next ? { tier: next, at: KINDS_NEEDED[next] } : null, newcomer: Math.max(0, NEWCOMER.until - kinds) };
}
export async function gachaState(db: Db | Tx, playerId: string): Promise<GachaState> {
  const [player] = await db.select({ drawsSinceRare: players.drawsSinceRare, loadout: players.loadout }).from(players).where(eq(players.id, playerId));
  if (!player) throw unauthorized();
  const [guests, kinds, day] = [await guestsOf(db, playerId), await kindsOf(db, playerId), dayOf()];
  const [guest] = guests;
  const { drawsSinceRare } = player;
  const lost = await trailsOf(db, playerId);
  const sharesWith = (lure?: Charm) => tierShares({ drawsSinceRare, kinds, lure, trails: lost.map(({ speciesId }) => speciesId) });
  const plain = sharesWith();
  return {
    place: 'glade', places: [], shadows: null,
    encounter: guest ? guestView(guest, await meetOf(db, player, guest, kinds), await meetingWith(db, playerId, guest, guests)) : null,
    balances: await readBalances(db, playerId), waiting: Math.max(0, guests.length - 1),
    pity: { drawsSinceRare, guaranteedAt: RARE_GUARANTEE, rareTier: RARE_TIER, chance: chanceOfTiers(plain, RARE_TIERS) },
    lures: LURES.map(({ charm, cost, text, tiers }) => ({ charm, cost, text, shift: tiers.length ? { from: chanceOfTiers(plain, tiers), to: chanceOfTiers(sharesWith(charm), tiers) } : null })),
    trails: lost.map(({ speciesId, escapes }) => ({ species: speciesView(getSpecies(speciesId)), escapes })),
    favoured: { elements: favouredOn(day.index), endsAt: day.endsAt }, standing: standingOf(kinds),
  };
}

export const drawGuest = (db: Db, random: Random, playerId: string, { currentEncounterId, lure }: DrawBody) => withPlayer(db, playerId, async (tx, player) => {
  if (!player.starterTaken) throw rejected('starter_needed', 'Choose your first partner before searching');
  const [current, ...waiting] = await guestsOf(tx, playerId);
  if ((current?.id ?? null) !== currentEncounterId) throw movedOn();
  if (current?.approach) throw conflict('approach_open', 'It is waiting for you to finish the approach');
  if (current) await tx.update(encounters).set({ status: 'skipped' }).where(eq(encounters.id, current.id));
  // Guests of an old party are already paid for
  if (!waiting.length) await search(tx, random, player, lure);
  return gachaState(tx, playerId);
});
async function search(tx: Tx, random: Random, { id: playerId, drawsSinceRare }: PlayerRow, lure: DrawBody['lure']) {
  const price = lure ? LURES.find(({ charm }) => charm === lure) : { charm: 'draw' as const, cost: 1 };
  if (!price) throw rejected('no_lure', 'Nobody comes for that');
  const found = rollEncounter(random, {
    drawsSinceRare, lure, kinds: await kindsOf(tx, playerId), favoured: favouredOn(dayOf().index), trails: (await trailsOf(tx, playerId)).map(({ speciesId }) => speciesId),
  });
  const { species, trail, favoured } = found;
  const [created] = await tx.insert(encounters).values({ playerId, speciesId: species.id, trail, favoured, failedThrows: 0 }).returning();
  await spend(tx, playerId, price.charm, price.cost, 'draw', `draw:${created!.id}`);
  await count(tx, playerId, { draws: 1, [seenKey(species.id)]: 1 });
  await tx.update(players).set({ drawsSinceRare: found.drawsSinceRare }).where(eq(players.id, playerId));
}

async function guestFor(tx: Tx, playerId: string, { encounterId, refusals }: Pick<OfferBody, 'encounterId' | 'refusals'>): Promise<{ guest: EncounterRow; guests: EncounterRow[] }> {
  const guests = await guestsOf(tx, playerId);
  const [guest] = guests;
  if (!guest || guest.id !== encounterId || guest.failedThrows !== refusals) throw movedOn();
  return { guest, guests };
}
export const beginApproach = (db: Db, random: Random, playerId: string, { charm, ...body }: ApproachBody) => withPlayer(db, playerId, async (tx) => {
  const { guest } = await guestFor(tx, playerId, body);
  if (guest.approach) throw conflict('approach_open', 'The bait is already out');
  const species = getSpecies(guest.speciesId);
  await spend(tx, playerId, charm, 1, 'approach', `approach:${guest.id}:${guest.failedThrows}`);
  await tx.update(encounters).set({ approach: drawApproach(random, charm, species.tier, natureOf(species) ?? 'curious') }).where(eq(encounters.id, guest.id));
  return gachaState(tx, playerId);
});

export const makeOffer = (db: Db, random: Random, playerId: string, { touches, ...body }: OfferBody): Promise<OfferResult> => withPlayer(db, playerId, async (tx, player) => {
  const { guest, guests } = await guestFor(tx, playerId, body);
  const approach = completed(guest.approach);
  if (!approach) throw conflict('no_approach', 'Put some bait out first');
  const { charm } = approach;
  if (!touches && !BAIT[charm].sure && await meetingWith(tx, playerId, guest, guests) !== 'crew') throw rejected('not_known', 'Your Familiars have not met this kind yet. This one is up to you');
  const judged = touches ? judgeTouches(approach, touches) : steadyTouches(approach);
  const quality = qualityOf(judged, charm);
  const meet = await meetOf(tx, player, guest, await kindsOf(tx, playerId));
  const chance = offerChance(meet, charm, quality);
  const told = { chance, touches: judged, quality: Math.round(quality * 100), mended: mendedOf(judged, charm) };
  if (!accepts(random, chance)) return { ...told, ...await refuse(tx, player, guest), caught: false, creature: null, duplicate: null, state: await gachaState(tx, playerId) };
  await count(tx, playerId, { befriended: 1, moonCharmsUsed: charm === 'moon' ? 1 : 0 });
  await tx.update(encounters).set({ status: 'caught', approach: null }).where(eq(encounters.id, guest.id));
  await tx.delete(trails).where(and(eq(trails.playerId, playerId), eq(trails.speciesId, guest.speciesId)));
  const { creature, duplicate } = await addCreature(tx, playerId, guest.speciesId, `catch:${guest.id}`);
  return { ...told, caught: true, escaped: false, consolation: {}, creature: await viewOf(tx, creature), duplicate, state: await gachaState(tx, playerId) };
});
async function refuse(tx: Tx, { id: playerId }: PlayerRow, guest: EncounterRow): Promise<Pick<OfferResult, 'escaped' | 'consolation'>> {
  const refusals = guest.failedThrows + 1;
  const escaped = refusals >= attemptsOf(guest);
  await tx.update(encounters).set({ failedThrows: refusals, approach: null, ...(escaped && { status: 'escaped' as const }) }).where(eq(encounters.id, guest.id));
  if (!escaped) return { escaped, consolation: {} };
  await tx.insert(trails).values({ playerId, speciesId: guest.speciesId }).onConflictDoUpdate({ target: [trails.playerId, trails.speciesId], set: { escapes: sql`${trails.escapes} + 1` } });
  await grantReward(tx, playerId, ESCAPE_COMFORT, 'escape', `escape:${guest.id}`);
  return { escaped, consolation: ESCAPE_COMFORT };
}
