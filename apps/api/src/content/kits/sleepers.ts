import type { Kit } from '../effects.js';
import { AXOLULLABY_MOVES } from '../sleepers/axolullaby.js';
import { FUGURNACE_MOVES } from '../sleepers/fugurnace.js';
import { HARROWHULL_MOVES } from '../sleepers/harrowhull.js';
import { HOROLOGGERHEAD_MOVES } from '../sleepers/horologgerhead.js';
import { TEMPESTEEL_MOVES } from '../sleepers/tempesteel.js';

// Three of its moves for the Almanac. In a fight it follows its pattern
export const SLEEPER_KITS = {
  harrowhull: { knack: HARROWHULL_MOVES.loosePlanks, signature: HARROWHULL_MOVES.inkBroadside, ultimate: HARROWHULL_MOVES.everybodyUnder },
  axolullaby: { knack: AXOLULLABY_MOVES.softTail, signature: AXOLULLABY_MOVES.hushNow, ultimate: AXOLULLABY_MOVES.goodNight },
  fugurnace: { knack: FUGURNACE_MOVES.glassSpit, signature: FUGURNACE_MOVES.flare, ultimate: FUGURNACE_MOVES.glassStorm },
  tempesteel: { knack: TEMPESTEEL_MOVES.tailSnap, signature: TEMPESTEEL_MOVES.coldCurrent, ultimate: TEMPESTEEL_MOVES.wholeSky },
  horologgerhead: { knack: HOROLOGGERHEAD_MOVES.slowPaddle, signature: HOROLOGGERHEAD_MOVES.gearTeeth, ultimate: HOROLOGGERHEAD_MOVES.twelfthStroke },
} satisfies Record<string, Kit>;
