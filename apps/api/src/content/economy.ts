import type { ArenaMode, Keepsake, Tier } from '@hollowtide/contracts';
import type { Amounts } from '../economy/ledger.js';

// Enough to find out what a first partner likes
export const STARTER_PANTRY: Amounts = { plum: 2, kelp: 2, nut: 2, root: 2, mint: 2 };
// Every source together gives about 1.75 baits for each search
export const WELCOME: Amounts = { draw: 8, reed: 12, shell: 4, pearl: 1, moon: 1, dust: 40 };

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
  normal: { draw: 2, reed: 3, shell: 1, dust: 15 },
  highStakes: { draw: 3, reed: 2, shell: 3, pearl: 1, dust: 35, shard: 5 },
};
export const MIN_WAGER_POWER = 0.8;
export const MOON_CHARM_CHANCE: Record<ArenaMode, number> = { normal: 0, highStakes: 0.08 };
export const LOSS_REWARDS: Amounts = { reed: 1, dust: 8 };
export const TEAM_SIZE = 3;
export const LOSS_MIN_ROUNDS = 3;
export const LOSS_EXP_SHARE = 0.3;
export const enemyExp = (level: number) => 18 + 6 * level;
export const trainerExpToNext = (level: number) => 80 + 40 * level;
export const TRAINER_LEVEL_REWARD: Amounts = { draw: 1, shell: 1, dust: 20 };
