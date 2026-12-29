import type { AffinityRank, ChancePart, ChanceView, Charm, Element, OddsResponse, PlaceId, Tier } from '@hollowtide/contracts';
import {
  APPROACH_BONUS, attemptsFor, BAIT, BASE_CHANCE, CHANCE_CAP, CHARMS, COMPANY, FAVOURED_FACTOR, KIN, KINDS_NEEDED, LURE_FACTOR, LURES, NEWCOMER, RARE_GROWS, RARE_GUARANTEE,
  RARE_TIER, STANDING, TIERS, TOUCH_WORTH, TRAIL_CHANCE, TRAIL_TRUST, TRUST_PER_REFUSAL, TUNE,
} from '../../content/capture.js';
import { FRESH_FACTOR, grownLevelOf, grownOf, LAST_FORM_SHARE, LENS_FACTOR, PASSING_FACTOR, placeNamed, PLACES, poolByTier } from '../../content/places.js';
import type { Species } from '../../content/species.js';

export type Random = () => number;
const pick = <T>(random: Random, list: T[]): T => list[Math.floor(random() * list.length)]!;
function weighted<T>(random: Random, list: T[], weight: (item: T) => number): T {
  let point = random() * list.reduce((sum, item) => sum + weight(item), 0);
  return list.find((item) => (point -= weight(item)) < 0) ?? list.at(-1)!;
}

// What decides how rare the next guest is
export interface Depth { place: PlaceId; drawsSinceRare: number; kinds: number; lure?: Charm }
// What decides who it is, within its tier
export interface Pull { favoured: Element[]; befriended: ReadonlySet<number>; passing: Species | null; lens: Element | null }
// Trails are those that lead to this hollow
export interface Search extends Depth, Pull { trails: Species[] }
export interface Found {
  species: Species;
  // Rises beside it where two come at once
  other: Species | null;
  trail: boolean; favoured: boolean; grownLevel: number | null; drawsSinceRare: number;
}

export const openTiers = (kinds: number) => TIERS.filter((tier) => kinds >= KINDS_NEEDED[tier]);
const isRare = (tier: Tier) => tier >= RARE_TIER;
export const RARE_TIERS = TIERS.filter(isRare);
const weightOf = ({ place, lure }: Pick<Depth, 'place' | 'lure'>) => {
  const { weights } = placeNamed(place);
  const pool = poolByTier(place);
  const favours = LURES.find(({ charm }) => charm === lure)?.tiers ?? [];
  // A tier that nobody here has never comes
  return (tier: Tier) => (pool.has(tier) ? weights[tier] * (favours.includes(tier) ? LURE_FACTOR : 1) : 0);
};
// Chance from 0 to 1 of each tier, before the promise, trails and later forms
export function plainShares({ kinds, ...where }: Omit<Depth, 'drawsSinceRare'>): Record<Tier, number> {
  const [open, weight] = [openTiers(kinds), weightOf(where)];
  const total = open.reduce((sum, tier) => sum + weight(tier), 0);
  return Object.fromEntries(TIERS.map((tier) => [tier, open.includes(tier) ? weight(tier) / total : 0])) as Record<Tier, number>;
}
const rareIn = (shares: Record<Tier, number>) => RARE_TIERS.reduce((sum, tier) => sum + shares[tier], 0);
// Chance from 0 to 1 that the next guest is rare
export function rareChance({ drawsSinceRare, ...depth }: Depth): number {
  const rare = rareIn(plainShares(depth));
  if (!rare) return 0;
  const at = drawsSinceRare + 1;
  if (at >= RARE_GUARANTEE) return 1;
  return Math.min(1, rare + Math.max(0, at - RARE_GROWS.from + 1) * (RARE_GROWS.by / 100));
}
// Percent of searches that go to somebody grown, or along a trail. A promised rare guest comes before both
const detours = ({ trails, ...depth }: Depth & Pick<Search, 'trails'>) =>
  (rareChance(depth) < 1 ? { grown: placeNamed(depth.place).grown, trail: trails.length ? TRAIL_CHANCE * 100 : 0 } : { grown: 0, trail: 0 });

// Later forms that dare to come, the last ones apart
function grownHere({ place, kinds }: Pick<Depth, 'place' | 'kinds'>) {
  const open = openTiers(kinds);
  const forms = grownOf(place).filter(({ tier }) => open.includes(tier));
  return { middle: forms.filter(({ grown }) => !grown), last: forms.filter(({ grown }) => grown) };
}
const shareIn = (forms: Species[], tier: Tier) => forms.filter((species) => species.tier === tier).length / forms.length;

// Chance from 0 to 1 of each tier, trails and later forms included
export function tierShares({ trails, ...depth }: Depth & Pick<Search, 'trails'>): Record<Tier, number> {
  const [rare, shares] = [rareChance(depth), plainShares(depth)];
  const usual = rareIn(shares);
  const { grown, trail } = detours({ trails, ...depth });
  const { middle, last } = grownHere(depth);
  return Object.fromEntries(TIERS.map((tier) => {
    const plain = shares[tier] && shares[tier] * (isRare(tier) ? rare / usual : (1 - rare) / (1 - usual));
    const later = ((100 - LAST_FORM_SHARE) * shareIn(middle, tier) + LAST_FORM_SHARE * shareIn(last, tier)) / 100;
    return [tier, ((100 - grown - trail) * plain + grown * later + (trail && trail * shareIn(trails, tier))) / 100];
  })) as Record<Tier, number>;
}
export const chanceOfTiers = (shares: Record<Tier, number>, tiers: readonly Tier[]) => Math.round(tiers.reduce((sum, tier) => sum + shares[tier], 0) * 1000) / 10;

const isOf = ({ elements }: Species, wanted: Element[]) => elements.some((element) => wanted.includes(element));
// How much more often than its neighbours in the tier
export const pullOn = (species: Species, { favoured, befriended, passing, lens }: Pull) =>
  (isOf(species, favoured) ? FAVOURED_FACTOR : 1) * (befriended.has(species.id) ? 1 : FRESH_FACTOR) * (species === passing ? PASSING_FACTOR : 1) * (lens && isOf(species, [lens]) ? LENS_FACTOR : 1);

export function rollEncounter(random: Random, search: Search): Found {
  const found = (species: Species, how: Partial<Found> = {}): Found => ({
    species, other: null, trail: false, favoured: isOf(species, search.favoured), grownLevel: grownLevelOf(species), drawsSinceRare: isRare(species.tier) ? 0 : search.drawsSinceRare + 1, ...how,
  });
  const neighbour = (tier: Tier, except?: Species) => {
    const pool = poolByTier(search.place).get(tier)!.filter((species) => species !== except);
    return pool.length ? weighted(random, pool, (species) => pullOn(species, search)) : null;
  };
  // Whoever is alone in its tier comes alone, and so does somebody grown
  const beside = (species: Species) => (placeNamed(search.place).habit.id === 'shadows' && species.evolvesFrom === null ? neighbour(species.tier, species) : null);

  const { grown, trail } = detours(search);
  const point = random() * 100;
  if (point < grown) {
    const { middle, last } = grownHere(search);
    return found(pick(random, random() * 100 < LAST_FORM_SHARE ? last : middle));
  }
  if (point < grown + trail) {
    const species = pick(random, search.trails);
    return found(species, { trail: true, other: beside(species) });
  }
  const rare = random() < rareChance(search);
  const tier = weighted(random, openTiers(search.kinds).filter((each) => isRare(each) === rare), weightOf(search));
  const species = neighbour(tier)!;
  return found(species, { other: beside(species) });
}

// Trust counts refusals, and more for somebody who got away before. Kin is the closest of its family in the crew
export interface Meet { tier: Tier; trust: number; kinds: number; company: boolean; kin: AffinityRank | null }
const PART_NAMES: Record<ChancePart['id'], string> = {
  base: 'This kind', trust: 'Trust from earlier attempts', standing: 'Kinds befriended', company: 'Your lead shares an element', kin: 'A friend of its family vouches for you', newcomer: `Newcomer's luck: ${NEWCOMER.least}% at least, up to ${NEWCOMER.best}% with good touches`,
};
export function partsOf({ trust, kinds, company, kin }: Meet): ChancePart[] {
  const part = (id: ChancePart['id'], factor: number): ChancePart => ({ id, name: PART_NAMES[id], factor });
  return [
    part('base', 1), ...(trust ? [part('trust', 1 + trust * TRUST_PER_REFUSAL)] : []), ...(kinds ? [part('standing', 1 + Math.min(STANDING.upTo, kinds * STANDING.perKind))] : []),
    ...(company ? [part('company', 1 + COMPANY)] : []), ...(kin === null ? [] : [part('kin', 1 + KIN.owned + kin * KIN.perRank)]), ...(kinds < NEWCOMER.until ? [part('newcomer', 1)] : []),
  ];
}
const newcomerLuck = (quality: number) => NEWCOMER.least + (NEWCOMER.best - NEWCOMER.least) * quality;
// Percent, with one decimal
export function offerChance(meet: Meet, charm: Charm, quality: number): number {
  if (BAIT[charm].sure) return 100;
  const chance = partsOf(meet).reduce((total, { factor }) => total * factor, BASE_CHANCE[meet.tier] * BAIT[charm].factor * (1 + APPROACH_BONUS * quality));
  const least = meet.kinds < NEWCOMER.until ? newcomerLuck(quality) : 0;
  return Math.round(Math.min(CHANCE_CAP, Math.max(least, chance)) * 10) / 10;
}
export const accepts = (random: Random, chance: number) => random() * 100 < chance;
export const chancesFor = (meet: Meet) => Object.fromEntries(CHARMS.map((charm): [Charm, ChanceView] =>
  [charm, { least: offerChance(meet, charm, BAIT[charm].forgives ? TOUCH_WORTH.good : 0), best: offerChance(meet, charm, 1) }])) as Record<Charm, ChanceView>;

// Before trust, standing, company and kin
const plainChances = (tier: Tier) => {
  const plain = (charm: Charm, quality: number) => (BAIT[charm].sure ? 100 : Math.round(BASE_CHANCE[tier] * BAIT[charm].factor * (1 + APPROACH_BONUS * quality) * 10) / 10);
  return Object.fromEntries(CHARMS.map((charm) => [charm, { least: plain(charm, BAIT[charm].forgives ? TOUCH_WORTH.good : 0), best: BAIT[charm].sure ? 100 : Math.min(CHANCE_CAP, plain(charm, 1)) }])) as Record<Charm, ChanceView>;
};
const percent = (share: number) => Math.round(share * 1000) / 10;
export const publishedOdds = (): OddsResponse => ({
  places: PLACES.map(({ id, name, weights, grown }) => ({
    id, name, encounter: TIERS.map((tier) => ({ tier, chance: weights[tier], speciesCount: poolByTier(id).get(tier)?.length ?? 0 })), grown: { chance: grown, last: LAST_FORM_SHARE },
  })),
  kindsNeeded: TIERS.map((tier) => ({ tier, kinds: KINDS_NEEDED[tier] })),
  factors: { favoured: FAVOURED_FACTOR, fresh: FRESH_FACTOR, passing: PASSING_FACTOR, lens: LENS_FACTOR },
  kin: { owned: percent(KIN.owned), perRank: percent(KIN.perRank), glowPerRank: percent(KIN.glowPerRank) }, mate: { touch: 'good', text: 'Good on every ring, never Perfect' },
  catch: TIERS.map((tier) => ({ tier, base: BASE_CHANCE[tier], attempts: attemptsFor(tier), chances: plainChances(tier) })),
  charms: Object.fromEntries(CHARMS.map((charm) => [charm, { factor: BAIT[charm].factor, text: BAIT[charm].text }])) as OddsResponse['charms'],
  approach: { least: 1, best: 1 + APPROACH_BONUS, tune: TUNE },
  pity: { guaranteedAt: RARE_GUARANTEE, rareTier: RARE_TIER, growsFrom: RARE_GROWS.from, growsBy: RARE_GROWS.by },
  trust: TRUST_PER_REFUSAL * 100, standing: { perKind: STANDING.perKind * 100, upTo: STANDING.upTo * 100 }, company: COMPANY * 100, cap: CHANCE_CAP, trailChance: TRAIL_CHANCE * 100,
  trailTrust: TRAIL_TRUST, newcomer: NEWCOMER,
});
