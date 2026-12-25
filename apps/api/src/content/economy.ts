import type { ArenaMode, Charm, Keepsake, Tier } from '@hollowtide/contracts';
import type { Amounts } from '../economy/ledger.js';

// Enough to find out what a first partner likes
export const STARTER_PANTRY: Amounts = { plum: 2, kelp: 2, nut: 2, root: 2, mint: 2 };
export const WELCOME: Amounts = { draw: 10, reed: 8, shell: 6, pearl: 4, moon: 1, dust: 40 };

export const ENCOUNTER_WEIGHTS: Record<Tier, number> = { 1: 14, 2: 30, 3: 14, 4: 24, 5: 10, 6: 5.5, 7: 2, 8: 0.5 };
export const RARE_TIER: Tier = 6;
export const RARE_GUARANTEE = 30;
export const FAILED_THROW_BONUS = 5;
export const PARTY_SIZE = 5;
export const CATCH_CHANCE: Record<Tier, Record<Charm, number>> = {
  1: { reed: 80, shell: 100, pearl: 100, moon: 100 },
  2: { reed: 70, shell: 100, pearl: 100, moon: 100 },
  3: { reed: 50, shell: 75, pearl: 100, moon: 100 },
  4: { reed: 40, shell: 60, pearl: 80, moon: 100 },
  5: { reed: 30, shell: 45, pearl: 60, moon: 100 },
  6: { reed: 20, shell: 30, pearl: 40, moon: 100 },
  7: { reed: 12, shell: 18, pearl: 24, moon: 100 },
  8: { reed: 8, shell: 12, pearl: 16, moon: 100 },
};

export const DUPLICATE_DUST = 10;
// The last stars are earned with shards
export const DUPLICATE_STAR_LIMIT = 3;
export const duplicateShards = (tier: Tier) => tier * 3;
export const starUpCost = (star: number) => [20, 50, 120, 240][star - 1]!;
export const skillUpgradeCost = (rank: number) => 20 * rank * (rank + 1);

// One for each island
export const KEEPSAKES: Record<Keepsake, { name: string; many: string; island: string }> = {
  bell: { name: 'Bell Shard', many: 'Bell Shards', island: 'drybell' },
  wick: { name: 'Unburnt Wick', many: 'Unburnt Wicks', island: 'lanternmire' },
  glass: { name: 'Kiln Glass', many: 'pieces of Kiln Glass', island: 'kiln' },
  feather: { name: 'Vane Feather', many: 'Vane Feathers', island: 'vane' },
  drop: { name: 'Still Drop', many: 'Still Drops', island: 'stillwater' },
};
export const KEEPSAKE_IDS = Object.keys(KEEPSAKES) as Keepsake[];
export const keepsakeOf = (islandId: string) => KEEPSAKE_IDS.find((id) => KEEPSAKES[id].island === islandId);
// Extra for whoever can still evolve
export const GROWING_EXP_BONUS = 0.25;

export const WIN_REWARDS: Record<ArenaMode, Amounts> = {
  normal: { draw: 2, reed: 3, shell: 2, pearl: 1, dust: 15 },
  highStakes: { draw: 4, reed: 2, shell: 3, pearl: 2, dust: 35, shard: 5 },
};
export const MIN_WAGER_POWER = 0.8;
export const MOON_CHARM_CHANCE: Record<ArenaMode, number> = { normal: 0, highStakes: 0.15 };
export const LOSS_REWARDS: Amounts = { reed: 1, dust: 5 };
export const TEAM_SIZE = 3;
export const LOSS_MIN_ROUNDS = 3;
export const LOSS_EXP_SHARE = 0.3;
export const enemyExp = (level: number) => 18 + 6 * level;
export const trainerExpToNext = (level: number) => 80 + 40 * level;
export const TRAINER_LEVEL_REWARD: Amounts = { draw: 2, shell: 2, dust: 20 };
