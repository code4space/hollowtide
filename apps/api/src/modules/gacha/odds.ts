import type { Charm, OddsResponse, Tier } from '@hollowtide/contracts';
import { CATCH_CHANCE, ENCOUNTER_WEIGHTS, FAILED_THROW_BONUS, RARE_GUARANTEE, RARE_TIER } from '../../content/economy.js';
import { SPECIES_BY_TIER, type Species } from '../../content/species.js';

export type Random = () => number;
export const TIERS = [1, 2, 3, 4, 5, 6, 7, 8] as Tier[];
const CHARMS: Charm[] = ['reed', 'shell', 'pearl', 'moon'];

export const catchChance = (tier: Tier, charm: Charm, failedThrows: number) =>
  Math.min(100, CATCH_CHANCE[tier][charm] + failedThrows * FAILED_THROW_BONUS);
export const catches = (random: Random, chance: number) => random() * 100 < chance;
export const chancesFor = (tier: Tier, failedThrows: number) =>
  Object.fromEntries(CHARMS.map((charm) => [charm, catchChance(tier, charm, failedThrows)])) as Record<Charm, number>;

export function rollEncounter(random: Random, drawsSinceRare: number): { species: Species; drawsSinceRare: number } {
  const guaranteed = drawsSinceRare + 1 >= RARE_GUARANTEE;
  const tiers = guaranteed ? TIERS.filter((tier) => tier >= RARE_TIER) : TIERS;
  let point = random() * tiers.reduce((sum, tier) => sum + ENCOUNTER_WEIGHTS[tier], 0);
  const tier = tiers.find((candidate) => (point -= ENCOUNTER_WEIGHTS[candidate]) < 0) ?? tiers.at(-1)!;
  const pool = SPECIES_BY_TIER.get(tier)!;
  return { species: pool[Math.floor(random() * pool.length)]!, drawsSinceRare: tier >= RARE_TIER ? 0 : drawsSinceRare + 1 };
}

export const publishedOdds = (): OddsResponse => ({
  encounter: TIERS.map((tier) => ({ tier, chance: ENCOUNTER_WEIGHTS[tier], speciesCount: SPECIES_BY_TIER.get(tier)!.length })),
  catch: TIERS.map((tier) => ({ tier, chances: chancesFor(tier, 0) })),
  pity: { guaranteedAt: RARE_GUARANTEE, rareTier: RARE_TIER, bonusPerFailedThrow: FAILED_THROW_BONUS },
});
