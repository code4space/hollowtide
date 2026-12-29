import type { WeatherId } from '@hollowtide/contracts';

export type MemoryKey =
  | 'wins' | 'knockouts' | 'guards' | 'healed' | 'struck' | 'poisoned' | 'slept' | 'chilled' | 'reactions'
  | 'lastStanding' | 'rains' | 'heats' | 'storms' | 'dusks' | 'long';
export type Memories = Partial<Record<MemoryKey, number>>;

export const LONG_BATTLE = 8;
export const WEATHER_MEMORY: Partial<Record<WeatherId, MemoryKey>> = { springTide: 'rains', kilnHeat: 'heats', thunderhead: 'storms', longDusk: 'dusks' };

export const MEMORY_TEXT: Record<MemoryKey, (amount: string) => string> = {
  wins: (n) => `Win ${n} battles together`,
  knockouts: (n) => `Knock out ${n} foes`,
  guards: (n) => `Break ${n} Guards`,
  healed: (n) => `Give back ${n} HP`,
  struck: (n) => `Take ${n} hits`,
  poisoned: (n) => `Poison ${n} foes`,
  slept: (n) => `Put ${n} foes to sleep`,
  chilled: (n) => `Chill ${n} foes`,
  reactions: (n) => `Set off ${n} reactions`,
  lastStanding: (n) => `Win ${n} times as the last one standing`,
  rains: (n) => `Win ${n} battles in Spring Tide`,
  heats: (n) => `Win ${n} battles in Kiln Heat`,
  storms: (n) => `Win ${n} battles in a Thunderhead`,
  dusks: (n) => `Win ${n} battles in Long Dusk`,
  long: (n) => `Win ${n} battles that reach round ${LONG_BATTLE}`,
};
