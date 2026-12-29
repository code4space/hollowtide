import { eq } from 'drizzle-orm';
import type { ApproachBody, DrawBody, GachaState, OfferBody, OfferResult, ShadowBody } from '@hollowtide/contracts';
import { BAIT } from '../../content/capture.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { encounters, type EncounterRow } from '../../db/schema.js';
import { conflict, rejected } from '../../http/errors.js';
import { loadSnapshot } from '../journal/snapshot.js';
import { viewOf } from '../roster/service.js';
import { completed, judgeTouches, mendedOf, qualityOf, steadyTouches } from './approach.js';
import { guestsOf, meetingOf, movedOn, shadowsWait } from './guests.js';
import type { Random } from './odds.js';
import { answerTo, putOut } from './offers.js';
import { search } from './search.js';
import { callUp } from './shadows.js';
import { gachaState } from './state.js';

export { goToPlace, lookAround, pointLens } from './hollows.js';
export { callOnce } from './mate.js';
export { gachaState } from './state.js';
export { visitorsPage } from './visitors.js';

export const drawGuest = (db: Db, random: Random, playerId: string, { currentEncounterId, lure }: DrawBody): Promise<GachaState> => withPlayer(db, playerId, async (tx, player) => {
  if (!player.starterTaken) throw rejected('starter_needed', 'Choose your first partner before searching');
  const [current, ...waiting] = await guestsOf(tx, playerId);
  if (current?.shadows) throw shadowsWait();
  if ((current?.id ?? null) !== currentEncounterId) throw movedOn();
  if (current?.approach) throw conflict('approach_open', 'It is waiting for you to finish the approach');
  if (current) await tx.update(encounters).set({ status: 'skipped' }).where(eq(encounters.id, current.id));
  // Guests of an old party are already paid for
  if (!waiting.length) await search(tx, random, player, lure);
  return gachaState(tx, playerId);
});

export const callShadow = (db: Db, playerId: string, { index }: ShadowBody): Promise<GachaState> => withPlayer(db, playerId, async (tx) => {
  const [guest] = await guestsOf(tx, playerId);
  if (!guest?.shadows) throw conflict('no_shadows', 'The water is quite still. Nobody is waiting under it');
  await callUp(tx, guest, index);
  return gachaState(tx, playerId);
});

async function guestFor(tx: Tx, playerId: string, { encounterId, refusals }: Pick<OfferBody, 'encounterId' | 'refusals'>): Promise<{ guest: EncounterRow; guests: EncounterRow[] }> {
  const guests = await guestsOf(tx, playerId);
  const [guest] = guests;
  if (guest?.shadows) throw shadowsWait();
  if (!guest || guest.id !== encounterId || guest.failedThrows !== refusals) throw movedOn();
  return { guest, guests };
}
export const beginApproach = (db: Db, random: Random, playerId: string, { charm, ...body }: ApproachBody): Promise<GachaState> => withPlayer(db, playerId, async (tx) => {
  const { guest } = await guestFor(tx, playerId, body);
  if (guest.approach) throw conflict('approach_open', 'The bait is already out');
  await tx.update(encounters).set({ approach: await putOut(tx, random, guest, charm) }).where(eq(encounters.id, guest.id));
  return gachaState(tx, playerId);
});

export const makeOffer = (db: Db, random: Random, playerId: string, { touches, ...body }: OfferBody): Promise<OfferResult> => withPlayer(db, playerId, async (tx, player) => {
  const { guest, guests } = await guestFor(tx, playerId, body);
  const approach = completed(guest.approach);
  if (!approach) throw conflict('no_approach', 'Put some bait out first');
  const { charm } = approach;
  if (!touches && !BAIT[charm].sure && await meetingOf(tx, guest, guests) !== 'crew') throw rejected('not_known', 'Your Familiars have not met this kind yet. This one is up to you');
  const judged = touches ? judgeTouches(approach, touches) : steadyTouches(approach);
  const { kin } = (await loadSnapshot(tx, playerId)).facts;
  const { joined, ...answer } = await answerTo(tx, random, player, guest, charm, judged, kin.length);
  return {
    ...answer, touches: judged, quality: Math.round(qualityOf(judged, charm) * 100), mended: mendedOf(judged, charm), caught: joined !== null,
    creature: joined && await viewOf(tx, joined.creature), duplicate: joined?.duplicate ?? null, state: await gachaState(tx, playerId),
  };
});
