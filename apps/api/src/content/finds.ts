import type { IslandId } from './companions.js';

export type FindId = 'letterOne' | 'letterTwo' | 'letterThree' | 'letterFour' | 'heartPool' | 'mudBell' | 'mudLamp' | 'mudRope' | 'missingU';
export interface Find {
  id: FindId; name: string; text: string;
  // An island place, or a spot in the Cove
  at: { island: IslandId; node: string } | { spot: string };
  // Only turns up once this goal is on the board
  mission: string;
  // Shown to nobody else
  company?: { rank: number; text: string };
}

export const FINDS: Find[] = [
  {
    id: 'mudBell', name: 'A Buoy\'s Bell', at: { spot: 'mudflat' }, mission: 'mission-buoy-parts',
    text: 'A small brass bell, full of mud and one offended crab. You rinse it. Somewhere behind you, something in the mud sits up straight.',
  },
  {
    id: 'mudLamp', name: 'A Buoy\'s Lamp', at: { island: 'drybell', node: 'wreck' }, mission: 'mission-buoy-parts',
    text: 'Wedged under the bow of the wreck: a round lamp with a red glass. It must have rolled a long way to be the last thing these people saw.',
  },
  {
    id: 'mudRope', name: 'A Buoy\'s Rope', at: { island: 'drybell', node: 'crossing' }, mission: 'mission-buoy-parts',
    text: 'One rope of the bridge is much too good for the rest of it. Stamped on the end: PROPERTY OF THE HARBOUR. You tie in another and take it home.',
  },
  {
    id: 'missingU', name: 'The Missing U', at: { island: 'kiln', node: 'shed' }, mission: 'mission-buoy-letter',
    text: 'Nailed over the door for luck, painted red: an iron horseshoe that is not a horseshoe. An apprentice helps you take it down. The shed is no less lucky.',
  },
  {
    id: 'letterOne', name: 'Isolde\'s Letter', at: { island: 'drybell', node: 'stair' }, mission: 'mission-letters',
    text: 'Behind the third tin. "Mother, I keep your bell so well that nobody remembers it was yours. I should have said so while you could still tell me I was flat. Isolde."',
  },
  {
    id: 'letterTwo', name: 'Nettie\'s Letter', at: { island: 'lanternmire', node: 'osier' }, mission: 'mission-letters',
    text: 'Rolled up in the one bottle that does not hum. "To whoever has the night watch after me. I am not tired. I am frightened of the quiet. Please come early. Nettie."',
  },
  {
    id: 'letterThree', name: 'Tobin\'s Letter', at: { island: 'kiln', node: 'flue' }, mission: 'mission-letters',
    text: 'Between two warm bricks, the corners brown. "Dear wave, I drew you when I was seven. I gave you a face so that I could ask you nicely. I am still asking. Tobin."',
  },
  {
    id: 'letterFour', name: 'Orla\'s Letter', at: { island: 'vane', node: 'eye' }, mission: 'mission-letters',
    text: 'Folded very small, under the cushion of the chair. "Halden. I checked your figures and they are correct. I have not checked whether you are lonely. That was an omission. O.Q."',
  },
  {
    id: 'heartPool', name: 'The Pool That Listened', at: { island: 'lanternmire', node: 'hazel' }, mission: 'mission-letters-pool',
    text: 'You read all four aloud. Your Familiar leans on you the whole time. The water turns pink, then warm, and two green leaves open that were never leaves.',
    company: { rank: 3, text: 'You read all four aloud. The water waits, politely, for somebody who means it. Come back with a Familiar that is Close to you.' },
  },
];
export const findNamed = (id: string) => FINDS.find((find) => find.id === id);
