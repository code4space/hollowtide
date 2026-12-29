import type { ChancePart, ChanceView, Charm, Element, OddsResponse, Tier } from '@hollowtide/contracts';
import {
  APPROACH_BONUS, attemptsFor, BAIT, BASE_CHANCE, CHANCE_CAP, CHARMS, COMPANY, ENCOUNTER_WEIGHTS, FAVOURED_FACTOR, KINDS_NEEDED, LURE_FACTOR, LURES, NEWCOMER, RARE_GROWS, RARE_GUARANTEE,
  RARE_TIER, STANDING, TIERS, TOUCH_WORTH, TRAIL_CHANCE, TRAIL_TRUST, TRUST_PER_REFUSAL, TUNE,
} from '../../content/capture.js';
import { FRESH_FACTOR, LAST_FORM_SHARE, LENS_FACTOR, PASSING_FACTOR, PLACES, poolByTier } from '../../content/places.js';
import { getSpecies, SPECIES_BY_TIER, type Species } from '../../content/species.js';

export type Random = () => number;
const pick = <T>(random: Random, list: T[]): T => list[Math.floor(random() * list.length)]!;
function weighted<T>(random: Random, list: T[], weight: (item: T) => number): T {
  let point = random() * list.reduce((sum, item) => sum + weight(item), 0);
  return list.find((item) => (point -= weight(item)) < 0) ?? list.at(-1)!;
}

export interface Search { drawsSinceRare: number; kinds: number; favoured: Element[]; trails: number[]; lure?: Charm }
export interface Found { species: Species; trail: boolean; favoured: boolean; drawsSinceRare: number }

export const openTiers = (kinds: number) => TIERS.filter((tier) => kinds >= KINDS_NEEDED[tier]);
const isRare = (tier: Tier) => tier >= RARE_TIER;
const weightOf = (lure?: Charm) => {
  const favours = LURES.find(({ charm }) => charm === lure)?.tiers ?? [];
  return (tier: Tier) => ENCOUNTER_WEIGHTS[tier] * (favours.includes(tier) ? LURE_FACTOR : 1);
};
// Chance from 0 to 1 that the next guest is rare
export function rareChance({ drawsSinceRare, kinds, lure }: Pick<Search, 'drawsSinceRare' | 'kinds' | 'lure'>): number {
  const tiers = openTiers(kinds);
  const weight = weightOf(lure);
  const total = (list: Tier[]) => list.reduce((sum, tier) => sum + weight(tier), 0);
  const rare = total(tiers.filter(isRare));
  if (!rare) return 0;
  const at = drawsSinceRare + 1;
  if (at >= RARE_GUARANTEE) return 1;
  return Math.min(1, rare / total(tiers) + Math.max(0, at - RARE_GROWS.from + 1) * (RARE_GROWS.by / 100));
}
// Chance from 0 to 1 of each tier, trails included
export function tierShares({ trails, ...search }: Omit<Search, 'favoured'>): Record<Tier, number> {
  const [rare, open, weight] = [rareChance(search), openTiers(search.kinds), weightOf(search.lure)];
  const onTrail = trails.length && rare < 1 ? TRAIL_CHANCE : 0;
  return Object.fromEntries(TIERS.map((tier) => {
    const peers = open.filter((each) => isRare(each) === isRare(tier));
    const fresh = open.includes(tier) ? ((isRare(tier) ? rare : 1 - rare) * weight(tier)) / peers.reduce((sum, each) => sum + weight(each), 0) : 0;
    const followed = onTrail && trails.filter((id) => getSpecies(id).tier === tier).length / trails.length;
    return [tier, (1 - onTrail) * fresh + onTrail * followed];
  })) as Record<Tier, number>;
}
export const chanceOfTiers = (shares: Record<Tier, number>, tiers: readonly Tier[]) => Math.round(tiers.reduce((sum, tier) => sum + shares[tier], 0) * 1000) / 10;
export const RARE_TIERS = TIERS.filter(isRare);

export function rollEncounter(random: Random, search: Search): Found {
  const after = (species: Species) => (isRare(species.tier) ? 0 : search.drawsSinceRare + 1);
  const favoured = ({ elements }: Species) => elements.some((element) => search.favoured.includes(element));
  // A promised rare guest comes before any trail
  if (search.trails.length && rareChance(search) < 1 && random() < TRAIL_CHANCE) {
    const species = getSpecies(pick(random, search.trails));
    return { species, trail: true, favoured: favoured(species), drawsSinceRare: after(species) };
  }
  const rare = random() < rareChance(search);
  const tier = weighted(random, openTiers(search.kinds).filter((each) => isRare(each) === rare), weightOf(search.lure));
  const species = weighted(random, SPECIES_BY_TIER.get(tier)!, (each) => (favoured(each) ? FAVOURED_FACTOR : 1));
  return { species, trail: false, favoured: favoured(species), drawsSinceRare: after(species) };
}

// Trust counts refusals, and more for somebody who got away before
export interface Meet { tier: Tier; trust: number; kinds: number; company: boolean }
const PART_NAMES: Record<ChancePart['id'], string> = {
  base: 'This kind', trust: 'Trust from earlier attempts', standing: 'Kinds befriended', company: 'Your lead shares an element', kin: 'A friend of its family vouches for you', newcomer: `Newcomer's luck: ${NEWCOMER.least}% at least, up to ${NEWCOMER.best}% with good touches`,
};
export function partsOf({ trust, kinds, company }: Meet): ChancePart[] {
  const part = (id: ChancePart['id'], factor: number): ChancePart => ({ id, name: PART_NAMES[id], factor });
  return [
    part('base', 1), ...(trust ? [part('trust', 1 + trust * TRUST_PER_REFUSAL)] : []), ...(kinds ? [part('standing', 1 + Math.min(STANDING.upTo, kinds * STANDING.perKind))] : []),
    ...(company ? [part('company', 1 + COMPANY)] : []), ...(kinds < NEWCOMER.until ? [part('newcomer', 1)] : []),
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

// Before trust, standing and company
const plainChances = (tier: Tier) => {
  const plain = (charm: Charm, quality: number) => (BAIT[charm].sure ? 100 : Math.round(BASE_CHANCE[tier] * BAIT[charm].factor * (1 + APPROACH_BONUS * quality) * 10) / 10);
  return Object.fromEntries(CHARMS.map((charm) => [charm, { least: plain(charm, BAIT[charm].forgives ? TOUCH_WORTH.good : 0), best: BAIT[charm].sure ? 100 : Math.min(CHANCE_CAP, plain(charm, 1)) }])) as Record<Charm, ChanceView>;
};
export const publishedOdds = (): OddsResponse => ({
  places: PLACES.map(({ id, name, weights, grown }) => ({
    id, name, encounter: TIERS.map((tier) => ({ tier, chance: weights[tier], speciesCount: poolByTier(id).get(tier)?.length ?? 0 })), grown: { chance: grown, last: LAST_FORM_SHARE },
  })),
  kindsNeeded: TIERS.map((tier) => ({ tier, kinds: KINDS_NEEDED[tier] })),
  factors: { favoured: FAVOURED_FACTOR, fresh: FRESH_FACTOR, passing: PASSING_FACTOR, lens: LENS_FACTOR },
  kin: { owned: 15, perRank: 5, glowPerRank: 4 }, mate: { touch: 'good', text: 'Good on every ring, never Perfect' },
  catch: TIERS.map((tier) => ({ tier, base: BASE_CHANCE[tier], attempts: attemptsFor(tier), chances: plainChances(tier) })),
  charms: Object.fromEntries(CHARMS.map((charm) => [charm, { factor: BAIT[charm].factor, text: BAIT[charm].text }])) as OddsResponse['charms'],
  approach: { least: 1, best: 1 + APPROACH_BONUS, tune: TUNE },
  pity: { guaranteedAt: RARE_GUARANTEE, rareTier: RARE_TIER, growsFrom: RARE_GROWS.from, growsBy: RARE_GROWS.by },
  trust: TRUST_PER_REFUSAL * 100, standing: { perKind: STANDING.perKind * 100, upTo: STANDING.upTo * 100 }, company: COMPANY * 100, cap: CHANCE_CAP, trailChance: TRAIL_CHANCE * 100,
  trailTrust: TRAIL_TRUST, newcomer: NEWCOMER,
});
