import type { Food, Gift, Taste, Treat } from '@hollowtide/contracts';

export const FOODS: Record<Food, { name: string; many: string; taste: Taste }> = {
  plum: { name: 'Dew Plum', many: 'Dew Plums', taste: 'sweet' },
  kelp: { name: 'Kelp Cracker', many: 'Kelp Crackers', taste: 'salty' },
  nut: { name: 'Ember Nut', many: 'Ember Nuts', taste: 'spicy' },
  root: { name: 'Grumble Root', many: 'Grumble Roots', taste: 'bitter' },
  mint: { name: 'Frost Mint', many: 'Frost Mints', taste: 'fresh' },
};
export const GIFTS: Record<Gift, { name: string; many: string }> = {
  ribbon: { name: 'Sail Ribbon', many: 'Sail Ribbons' },
  marble: { name: 'Tide Marble', many: 'Tide Marbles' },
  whistle: { name: 'Reed Whistle', many: 'Reed Whistles' },
  pebble: { name: 'Warm Pebble', many: 'Warm Pebbles' },
  posy: { name: 'Shore Posy', many: 'Shore Posies' },
};
export const FOOD_IDS = Object.keys(FOODS) as Food[];
export const GIFT_IDS = Object.keys(GIFTS) as Gift[];
export const TREAT_IDS: Treat[] = [...FOOD_IDS, ...GIFT_IDS];
export const isFood = (treat: Treat): treat is Food => treat in FOODS;
export const treatName = (treat: Treat) => (isFood(treat) ? FOODS[treat] : GIFTS[treat]).name;
