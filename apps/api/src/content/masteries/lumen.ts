import type { Mastery } from '../masteries.js';
import { adds, deepens } from './write.js';

export const LUMEN_MASTERIES: Record<string, Mastery> = {
  brightShell: adds('Hard to Look At', 'The team takes 8% less damage until your next turn', { kind: 'condition', id: 'guarded', turns: 0, to: 'team', amount: 0.08 }),
  guidingBeam: deepens('Ground Lens', 'Chips 1 more Guard', 'hit', ({ guardDamage = 0 }) => ({ guardDamage: guardDamage + 1 })),
  falseHarbour: adds('Rocks Below', 'You return 10% of each hit for 2 turns', { kind: 'condition', id: 'thorns', turns: 2, to: 'self', amount: 0.1 }),
  shipbreaker: adds('Salvage', 'The wreck leaves you a thin barrier', { kind: 'barrier', scale: 0.5, to: 'self' }),
  focus: deepens('One Thing at a Time', 'That hit is another 10% harder', 'ready', ({ power = 0 }) => ({ power: power + 0.1 })),
  rainbowJab: adds('Too Fast to Count', 'You go first next round', { kind: 'hurry', to: 'self' }),
  halcyonDays: adds('Flat Calm', 'It takes 12% less damage until your next turn', { kind: 'condition', id: 'guarded', turns: 0, to: 'target', amount: 0.12 }),
  daybreak: adds('First Light', 'The team restores 3% HP at once', { kind: 'heal', share: 0.03, to: 'team' }),
  bothEnds: deepens('Dripping Wax', 'The candle burns the target 15% more often', 'status', ({ chance }) => ({ chance: Math.min(1, chance + 0.15) })),
  nightShift: adds('The Early Round', 'The team restores 3% HP', { kind: 'heal', share: 0.03, to: 'team' }),
};
