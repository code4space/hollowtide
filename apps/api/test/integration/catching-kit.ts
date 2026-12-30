import type { ApproachView, Charm, EncounterView, GachaState, OfferResult, PlaceId, Press } from '@hollowtide/contracts';
import { ISLANDS } from '../../src/content/islands.js';
import { speciesNamed, type Species } from '../../src/content/species.js';
import { creatures, encounters } from '../../src/db/schema.js';
import { openIsland, type Player } from './adventure-kit.js';
import type { Game } from './harness.js';

export const shore = async (p: Player): Promise<GachaState> => (await p.call('get', '/gacha')).body;
export const draw = (p: Player, currentEncounterId: string | null = null, lure?: Charm) => p.call('post', '/gacha/draw', { currentEncounterId, ...(lure && { lure }) });
export const bait = (p: Player, { id, refusals }: Pick<EncounterView, 'id' | 'refusals'>, charm: Charm = 'reed') => p.call('post', '/gacha/approach', { encounterId: id, charm, refusals });
export const offer = (p: Player, { id, refusals }: Pick<EncounterView, 'id' | 'refusals'>, touches: Press[] | null = []) => p.call('post', '/gacha/offer', { encounterId: id, refusals, touches });
export const perfect = ({ rings }: ApproachView) => rings.filter(({ decoy }) => !decoy).map(({ meets, hold }): Press => (hold === null ? meets : [meets, meets + hold]));

// Somebody of this kind stands at the shore, without a search
export async function guestOf(game: Game, p: Player, name: string, values: Partial<typeof encounters.$inferInsert> = {}): Promise<EncounterView> {
  await game.db.insert(encounters).values({ playerId: p.id, speciesId: speciesNamed(name).id, ...values });
  return (await shore(p)).encounter!;
}
// Bait and touches in one go, with the answer decided before
export async function tryFor(game: Game, p: Player, says: 'yes' | 'no', charm: Charm = 'reed', touches?: Press[]): Promise<OfferResult> {
  const { encounter } = await shore(p);
  const ready = (await bait(p, encounter!, charm)).body as GachaState;
  game.dice.next = says === 'yes' ? 0 : 0.999999;
  const answer = await offer(p, encounter!, touches ?? perfect(ready.encounter!.approach!));
  game.dice.next = null;
  if (answer.status !== 200) throw new Error(JSON.stringify(answer.body));
  return answer.body;
}

// Kinds in the crew, first of the list first
export const befriend = (game: Game, p: Player, species: Species[]) => game.db.insert(creatures).values(species.map(({ id }) => ({ playerId: p.id, speciesId: id, temperament: 'even' as const })));
// Every island is finished, so all three hollows are open
export async function wanderer(game: Game): Promise<Player> {
  const p = await game.join();
  await openIsland(game, p, ISLANDS.at(-1)!.id, { completed: true });
  return p;
}
export const goTo = (p: Player, place: PlaceId) => p.call('post', '/gacha/place', { place });
export const wandererAt = async (game: Game, place: PlaceId): Promise<Player> => {
  const p = await wanderer(game);
  const { status, body } = await goTo(p, place);
  if (status !== 200) throw new Error(JSON.stringify(body));
  return p;
};
export const placeIn = ({ places }: GachaState, id: PlaceId) => places.find((place) => place.id === id)!;
