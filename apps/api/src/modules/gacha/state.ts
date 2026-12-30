import { eq } from 'drizzle-orm';
import type { Charm, GachaState, PlaceId } from '@hollowtide/contracts';
import { favouredOn, KINDS_NEEDED, LURES, NEWCOMER, RARE_GUARANTEE, RARE_TIER, TIERS } from '../../content/capture.js';
import { placesOf } from '../../content/places.js';
import { speciesView } from '../../content/species.js';
import type { Db, Tx } from '../../db/client.js';
import { players } from '../../db/schema.js';
import { readBalances } from '../../economy/ledger.js';
import { unauthorized } from '../../http/errors.js';
import { loadSnapshot } from '../journal/snapshot.js';
import { guestsOf, guestView, meetingOf, meetOf } from './guests.js';
import { chanceOfTiers, openTiers, RARE_TIERS, tierShares } from './odds.js';
import { placeViews } from './places.js';
import { searchFrom } from './search.js';
import { shadowsView } from './shadows.js';
import { trailsOf } from './trails.js';

function standingOf(kinds: number): GachaState['standing'] {
  const next = TIERS.find((tier) => KINDS_NEEDED[tier] > kinds);
  return { kinds, tier: openTiers(kinds).at(-1)!, next: next ? { tier: next, at: KINDS_NEEDED[next] } : null, newcomer: Math.max(0, NEWCOMER.until - kinds) };
}

export async function gachaState(db: Db | Tx, playerId: string, arrived: PlaceId | null = null): Promise<GachaState> {
  const [player] = await db.select({ drawsSinceRare: players.drawsSinceRare, loadout: players.loadout, place: players.place, lens: players.lens }).from(players).where(eq(players.id, playerId));
  if (!player) throw unauthorized();
  const [guests, snapshot, trails] = [await guestsOf(db, playerId), await loadSnapshot(db, playerId), await trailsOf(db, playerId)];
  const [guest] = guests;
  const { place, drawsSinceRare } = player;
  const { facts: { kin }, day } = snapshot;
  const kinds = kin.length;
  const about = searchFrom(player, snapshot, trails);
  const sharesWith = (lure?: Charm) => tierShares({ ...about, lure });
  const plain = sharesWith();
  return {
    place, places: placeViews(player, snapshot, arrived), shadows: guest ? await shadowsView(db, guest) : null,
    encounter: guest && !guest.shadows ? guestView(guest, await meetOf(db, player, guest, kinds), await meetingOf(db, guest, guests), kin.some(({ id }) => id === guest.speciesId)) : null,
    balances: await readBalances(db, playerId), waiting: Math.max(0, guests.length - 1),
    pity: { drawsSinceRare, guaranteedAt: RARE_GUARANTEE, rareTier: RARE_TIER, chance: chanceOfTiers(plain, RARE_TIERS) },
    lures: LURES.map(({ charm, cost, text, tiers }) => ({ charm, cost, text, shift: tiers.length ? { from: chanceOfTiers(plain, tiers), to: chanceOfTiers(sharesWith(charm), tiers) } : null })),
    trails: trails.map(({ species, escapes }) => ({ species: speciesView(species), escapes, leadsTo: placesOf(species) })),
    favoured: { elements: favouredOn(day.index), endsAt: day.endsAt }, standing: standingOf(kinds),
  };
}
