import { eq } from 'drizzle-orm';
import type { Charm, OfferResult, Touch } from '@hollowtide/contracts';
import { ESCAPE_COMFORT } from '../../content/capture.js';
import { natureOf } from '../../content/companions.js';
import { masteryRank } from '../../content/mastery.js';
import { getSpecies, youngest } from '../../content/species.js';
import type { Tx } from '../../db/client.js';
import { encounters, type EncounterRow, type PlayerRow } from '../../db/schema.js';
import { grantReward, spend } from '../../economy/ledger.js';
import { count } from '../journal/counters.js';
import { addCreature, type Added } from '../roster/join.js';
import { loadMarks } from '../roster/mastery.js';
import { drawApproach, glowOfKin, qualityOf } from './approach.js';
import { attemptsOf, closestKin, meetOf } from './guests.js';
import { accepts, offerChance, type Random } from './odds.js';
import { endTrail, leaveTrail } from './trails.js';

// Spends the bait, and brings the rings that belong to it
export async function putOut(tx: Tx, random: Random, { id, playerId, speciesId, failedThrows, place }: EncounterRow, charm: Charm) {
  const species = getSpecies(speciesId);
  await spend(tx, playerId, charm, 1, 'approach', `approach:${id}:${failedThrows}`);
  const kinGlow = glowOfKin(await closestKin(tx, playerId, species), masteryRank((await loadMarks(tx, playerId))(youngest(species).id)));
  return drawApproach(random, charm, species.tier, natureOf(species) ?? 'curious', { place, kinGlow });
}

export interface Answer extends Pick<OfferResult, 'chance' | 'escaped' | 'consolation'> { joined: Added | null }
export async function answerTo(tx: Tx, random: Random, player: PlayerRow, guest: EncounterRow, charm: Charm, touches: Touch[], kinds: number): Promise<Answer> {
  const chance = offerChance(await meetOf(tx, player, guest, kinds), charm, qualityOf(touches, charm));
  if (!accepts(random, chance)) return { chance, joined: null, ...await refuse(tx, guest) };
  await count(tx, player.id, { befriended: 1, moonCharmsUsed: charm === 'moon' ? 1 : 0 });
  await tx.update(encounters).set({ status: 'caught', approach: null }).where(eq(encounters.id, guest.id));
  await endTrail(tx, player.id, guest.speciesId);
  return { chance, joined: await addCreature(tx, player.id, guest.speciesId, `catch:${guest.id}`, guest.grownLevel), escaped: false, consolation: {} };
}
async function refuse(tx: Tx, guest: EncounterRow): Promise<Pick<OfferResult, 'escaped' | 'consolation'>> {
  const refusals = guest.failedThrows + 1;
  const escaped = refusals >= attemptsOf(guest);
  await tx.update(encounters).set({ failedThrows: refusals, approach: null, ...(escaped && { status: 'escaped' as const }) }).where(eq(encounters.id, guest.id));
  if (!escaped) return { escaped, consolation: {} };
  await leaveTrail(tx, guest.playerId, guest.speciesId);
  await grantReward(tx, guest.playerId, ESCAPE_COMFORT, 'escape', `escape:${guest.id}`);
  return { escaped, consolation: ESCAPE_COMFORT };
}
