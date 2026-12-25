import type { CareAct, TideId } from '@hollowtide/contracts';
import type { Amounts } from '../economy/ledger.js';

// One a day, the same for everybody
export interface Tide {
  id: TideId; name: string; text: string; favours: CareAct[];
  // What every spot in the Cove gives on top
  extra?: Amounts;
  // Food is replaced by presents, or there is twice as much
  finds?: 'gifts' | 'double';
}
export const TIDES: Tide[] = [
  { id: 'lanternNight', name: 'Lantern Night', favours: ['rest', 'talk'], text: 'Lanterns are out along the whole shore. Nobody is in a hurry. Resting and talking mean more tonight.' },
  { id: 'gullRaid', name: 'Gull Raid', favours: ['play', 'practise'], finds: 'gifts', text: 'The gulls have eaten everything. They dropped what they could not swallow, so look for presents instead of food.' },
  { id: 'fogBell', name: 'Fog Bell', favours: ['talk', 'pet'], finds: 'double', text: 'Fog to the ankles, and a bell somewhere. Things wash in that would never come in daylight. Spots hold twice as much.' },
  { id: 'marketDay', name: 'Market Day', favours: ['feed', 'gift'], text: 'Oddment has put a plank across two barrels and calls it a market. Swap treats one for one, 3 times today.' },
  { id: 'fallingStars', name: 'Falling Stars', favours: ['rest', 'gift'], extra: { dust: 4 }, text: 'Stars are coming down over the water, small ones. Every spot in the Cove has a little dust on it.' },
];
export const SWAPS_A_DAY = 3;
export const eventOf = ({ index }: { index: number }): Tide => TIDES[index % TIDES.length]!;
