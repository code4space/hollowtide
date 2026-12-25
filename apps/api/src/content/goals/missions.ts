import type { FindId } from '../finds.js';
import type { Facts, Goal } from '../goals.js';

const having = (...ids: FindId[]) => ({ found }: Facts) => ids.filter(found).length;

// Long errands with somebody waiting at the end
const TALES: Omit<Goal, 'kind' | 'target'>[] = [
  {
    id: 'mission-buoy-parts', topic: 'explore', title: 'Something in the Mud', needs: 'story-drybell-warden', familiar: 'TBoy',
    measure: having('mudBell', 'mudLamp', 'mudRope'),
    text: 'A buoy lies in the harbour mud, being brave about it. It has lost its bell, its lamp and its rope. Try the mud, the wreck and the rope crossing on Drybell.',
    reward: { draw: 2, shell: 4, dust: 50, shard: 10 },
  },
  {
    id: 'mission-buoy-letter', topic: 'explore', title: 'One Letter Short', needs: 'mission-buoy-parts',
    measure: having('missingU'),
    text: 'There is a gap in his name where a letter used to be. Somebody on Kiln Atoll buys old iron off the beach, and nails it up for luck.',
    reward: { draw: 3, shell: 4, pearl: 1, dust: 60, shard: 8 },
  },
  {
    id: 'mission-letters', topic: 'explore', title: 'The Unsent Letters', needs: 'story-lanternmire-warden',
    measure: having('letterOne', 'letterTwo', 'letterThree', 'letterFour'),
    text: 'Four Wardens each wrote one letter, and hid it where nobody goes. Look in the places the charts of Drybell, Lanternmire, the Kiln and the Vane leave out.',
    reward: { draw: 4, shell: 5, pearl: 2, dust: 70, shard: 15 },
  },
  {
    id: 'mission-letters-pool', topic: 'bond', title: 'Said Out Loud', needs: 'mission-letters', familiar: 'Cupidkodok', titleReward: 'delivers-letters',
    measure: having('heartPool'),
    text: 'All four letters smell of still water. Read them where Lanternmire keeps no lamps, and bring a Familiar that is Close to you. It has to hear somebody mean it.',
    reward: { draw: 4, shell: 5, pearl: 2, dust: 100, shard: 20 },
  },
];
const PARTS: Record<string, number> = { 'mission-buoy-parts': 3, 'mission-letters': 4 };
export const MISSIONS: Goal[] = TALES.map((tale) => ({ ...tale, kind: 'story', target: PARTS[tale.id] ?? 1 }));
