import type { Mastery } from '../masteries.js';
import { adds, addsInside, deepens } from './write.js';

export const EMBER_MASTERIES: Record<string, Mastery> = {
  headlong: deepens('Through the Door', 'Chips 1 more Guard', 'hit', ({ guardDamage = 0 }) => ({ guardDamage: guardDamage + 1 })),
  stoke: adds('Sparks Everywhere', 'Each other foe has a 20% chance to be burned', { kind: 'status', status: 'burn', chance: 0.2, to: 'others' }),
  wildfireRun: deepens('Dry Grass', 'The first spark catches 15% more often', 'status', ({ chance }) => ({ chance: Math.min(1, chance + 0.15) })),
  backdraft: adds('Smoke Screen', 'The smoke lets you slip 15% of hits until your next turn', { kind: 'condition', id: 'evasion', turns: 0, to: 'self', amount: 0.15 }),
  whistle: deepens('Rolling Boil', 'Its next hit chips 1 more Guard', 'ready', ({ guard = 0 }) => ({ guard: guard + 1 })),
  warmDraught: adds('Honey in It', 'Cures the teammate as well', { kind: 'cure', to: 'target' }),
  curlUp: adds('Slow Bake', 'You restore 5% HP', { kind: 'heal', share: 0.05, to: 'self' }),
  bankTheCoals: deepens('Never Quite Out', 'The coat burns attackers 20% more often', 'condition', ({ id, amount = 0 }) => (id === 'cinders' ? { amount: Math.min(1, amount + 0.2) } : {})),
  snuffOut: addsInside('Pinched Wick', 'A fire you put out gives 10 Momentum', 'snuff', { kind: 'momentum', amount: 10 }),
  lastLight: addsInside('After the Candle', 'A fire you put out restores 8% HP to you', 'snuff', { kind: 'heal', share: 0.08, to: 'self' }),
  bigBreath: adds('Hot Glass', 'Whoever hits you has a 25% chance to be burned', { kind: 'condition', id: 'cinders', turns: 0, to: 'self', amount: 0.25 }),
  letItGo: deepens('Every Last Shard', 'The shards hit the other foes 20% harder', 'hit', ({ splash = 0 }) => ({ splash: splash + 0.2 })),
};
