import { eq } from 'drizzle-orm';
import type { Balances, CallBody, CallOffer, CallPlan, CallResult, CallStop, Charm, DuplicateView, ShadowView } from '@hollowtide/contracts';
import { grownOf, poolOf } from '../../content/places.js';
import { getSpecies, speciesView } from '../../content/species.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { encounters, type EncounterRow, type PlayerRow } from '../../db/schema.js';
import { combined, readBalances, type Amounts } from '../../economy/ledger.js';
import { rejected } from '../../http/errors.js';
import { loadSnapshot, type Snapshot } from '../journal/snapshot.js';
import { steadyTouches } from './approach.js';
import { guestsOf, meetingOf, movedOn } from './guests.js';
import { walkTo } from './hollows.js';
import type { Random } from './odds.js';
import { answerTo, putOut } from './offers.js';
import { search } from './search.js';
import { callUp } from './shadows.js';
import { gachaState } from './state.js';

// What the first mate says when it is the player's turn
const STOPS: Record<CallStop, (name: string) => string> = {
  grown: (name) => `${name} came to us grown. I have not moved since. This one is yours`,
  fresh: (name) => `We have never had a ${name}. I would rather you did this yourself`,
  species: (name) => `${name}, as you hoped. It is waiting for you`,
  tier: (name) => `${name} is as rare as you asked for. It is waiting for you`,
  approach: (name) => `You have bait out for ${name}. Finish that first`,
  noBait: () => 'The bait you gave me is used up',
  noDraws: () => 'No searches left. The hollow will still be here',
};
interface Turn { outcome: CallResult['outcome']; why?: CallStop; offers?: CallOffer[]; duplicate?: DuplicateView | null; spent?: Amounts }

const nextBait = (held: Balances, { bait }: CallPlan) => bait.find((charm) => held[charm] > 0);
async function lacksFor(tx: Tx, playerId: string, plan: CallPlan): Promise<CallStop | null> {
  const held = await readBalances(tx, playerId);
  if (!held.draw) return 'noDraws';
  return plan.offers && !nextBait(held, plan) ? 'noBait' : null;
}

// Says no more about strangers than the Almanac does
const canHopeFor = ({ place }: CallPlan, speciesId: number, { met }: Snapshot['facts']) => met.has(speciesId) && [...poolOf(place), ...grownOf(place)].some(({ id }) => id === speciesId);
// The one that was hoped for, then a new face, then the first
function wantedShadow(shadows: number[], { species }: CallPlan, befriended: ReadonlySet<number>): ShadowView['index'] {
  const at = [shadows.findIndex((id) => id === species), shadows.findIndex((id) => !befriended.has(id)), 0].find((index) => index >= 0);
  return at === 1 ? 1 : 0;
}
// Whoever is new, grown or hoped for is left to the player
function reasonToWait({ speciesId, grownLevel }: EncounterRow, plan: CallPlan, befriended: ReadonlySet<number>): CallStop | null {
  if (grownLevel !== null) return 'grown';
  if (!befriended.has(speciesId)) return 'fresh';
  if (speciesId === plan.species) return 'species';
  return plan.tier !== null && getSpecies(speciesId).tier >= plan.tier ? 'tier' : null;
}

// The same steps as an offer by hand, and every touch is Good
async function offerTo(tx: Tx, random: Random, player: PlayerRow, guest: EncounterRow, plan: CallPlan, kinds: number): Promise<Turn> {
  const offers: CallOffer[] = [];
  const spentOn: Charm[] = [];
  const turn = (outcome: Turn['outcome'], more: Partial<Turn> = {}): Turn => ({ outcome, offers, spent: spentOn.reduce<Amounts>((sum, charm) => combined(sum, { [charm]: 1 }), {}), ...more });
  for (let now = guest; offers.length < plan.offers; now = { ...now, failedThrows: now.failedThrows + 1 }) {
    const charm = nextBait(await readBalances(tx, player.id), plan);
    if (!charm) return turn('waits', { why: 'noBait' });
    const touches = steadyTouches(await putOut(tx, random, now, charm));
    const { chance, joined, escaped } = await answerTo(tx, random, player, now, charm, touches, kinds);
    offers.push({ charm, chance, accepted: joined !== null });
    spentOn.push(charm);
    if (joined) return turn('joined', { duplicate: joined.duplicate });
    if (escaped) return turn('escaped');
  }
  await tx.update(encounters).set({ status: 'skipped' }).where(eq(encounters.id, guest.id));
  return turn('passedBy');
}

// Shadows are nobody's encounter yet, so a page may not know their id
const isStale = (guest: EncounterRow | undefined, known: string | null) => (guest?.id ?? null) !== known && !(guest?.shadows && known === null);

// One guest for each request
export const callOnce = (db: Db, random: Random, playerId: string, { plan, currentEncounterId }: CallBody): Promise<CallResult> => withPlayer(db, playerId, async (tx, player) => {
  if (!player.starterTaken) throw rejected('starter_needed', 'Choose your first partner before searching');
  const { facts } = await loadSnapshot(tx, playerId);
  if (plan.species !== null && !canHopeFor(plan, plan.species, facts)) throw rejected('not_here', 'You have not met anybody of that kind who comes to this hollow');
  const [waiting] = await guestsOf(tx, playerId);
  if (isStale(waiting, currentEncounterId)) throw movedOn();

  const arrived = waiting || player.place === plan.place ? null : await walkTo(tx, playerId, plan.place);
  const lacks = waiting ? null : await lacksFor(tx, playerId, plan);
  if (lacks) return { guest: null, outcome: 'none', offers: [], duplicate: null, spent: {}, stop: { why: lacks, text: STOPS[lacks]('') }, state: await gachaState(tx, playerId, arrived) };

  const befriended = new Set(facts.kin.map(({ id }) => id));
  const risen = waiting ?? await search(tx, random, { ...player, place: plan.place });
  const guest = risen.shadows ? await callUp(tx, risen, wantedShadow(risen.shadows, plan, befriended)) : risen;
  const species = getSpecies(guest.speciesId);
  const met = { species: speciesView(species), meeting: await meetingOf(tx, guest, await guestsOf(tx, playerId)), grown: guest.grownLevel !== null, trail: guest.trail };

  const why = guest.approach ? 'approach' : reasonToWait(guest, plan, befriended);
  const { outcome, why: stopped, offers = [], duplicate = null, spent = {} }: Turn = why ? { outcome: 'waits', why } : await offerTo(tx, random, player, guest, plan, facts.kin.length);
  return {
    guest: met, outcome, offers, duplicate, spent: waiting ? spent : combined({ draw: 1 }, spent),
    stop: stopped ? { why: stopped, text: STOPS[stopped](species.name) } : null, state: await gachaState(tx, playerId, arrived),
  };
});
