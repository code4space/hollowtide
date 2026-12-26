import type { SleeperId, TwistId, WeatherId } from '@hollowtide/contracts';
import { AXOLULLABY } from './sleepers/axolullaby.js';
import { FUGURNACE } from './sleepers/fugurnace.js';
import { HARROWHULL } from './sleepers/harrowhull.js';
import { HOROLOGGERHEAD } from './sleepers/horologgerhead.js';
import { TEMPESTEEL } from './sleepers/tempesteel.js';
import type { SleeperDef } from './sleepers/types.js';

export const SLEEPERS: SleeperDef[] = [HARROWHULL, AXOLULLABY, FUGURNACE, TEMPESTEEL, HOROLOGGERHEAD];
const byId = new Map(SLEEPERS.map((sleeper) => [sleeper.id, sleeper]));
export const findSleeper = (id: string) => byId.get(id as SleeperId);
export function getSleeper(id: SleeperId): SleeperDef {
  const sleeper = byId.get(id);
  if (!sleeper) throw new Error(`Unknown Sleeper ${id}`);
  return sleeper;
}

// What makes the restless one of a week different
export interface TwistDef { id: TwistId; name: string; text: string; weather?: WeatherId; healing?: number; guard?: number; strength?: number; bulk?: number; resolve?: number; momentum?: number }
export const TWISTS: TwistDef[] = [
  { id: 'moonless', name: 'Moonless', text: 'The Long Dusk holds from the first round to the last.', weather: 'longDusk' },
  { id: 'ebb', name: 'Low Ebb', text: 'All healing gives back a third less.', healing: 0.67 },
  { id: 'thinIce', name: 'Thin Ice', text: 'Everybody has one Guard less, yours and its own.', guard: -1 },
  { id: 'heavyAir', name: 'Heavy Air', text: 'It has a quarter less health, and hits a quarter harder.', strength: 1.25, bulk: 0.75 },
  { id: 'echoes', name: 'Old Echoes', text: 'You begin with full Resolve, and with no Momentum at all.', resolve: 5, momentum: 0 },
];
export const getTwist = (id: TwistId | null) => TWISTS.find((twist) => twist.id === id) ?? null;
