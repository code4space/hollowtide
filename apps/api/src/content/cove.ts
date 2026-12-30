import type { CornerId, Food } from '@hollowtide/contracts';
import type { IslandId } from './companions.js';

// Where Familiars live, and what turns up there each day
export interface Corner { id: CornerId; name: string; opensWith: IslandId | null }
export const CORNERS: Corner[] = [
  { id: 'shore', name: 'The Shore', opensWith: null },
  { id: 'grove', name: 'The Reed Grove', opensWith: 'drybell' },
  { id: 'cave', name: 'The Tide Cave', opensWith: 'lanternmire' },
  { id: 'jetty', name: 'The Long Jetty', opensWith: 'kiln' },
];

export interface Spot { id: string; corner: CornerId; name: string; hint: string; foods: Food[]; says: string }
export const SPOTS: Spot[] = [
  { id: 'rockpool', corner: 'shore', name: 'Rock Pool', hint: 'Something in it is pretending to be a rock.', foods: ['kelp', 'mint'], says: 'The rock swims away. It has left you its lunch.' },
  { id: 'driftwood', corner: 'shore', name: 'Driftwood', hint: 'The pile was smaller yesterday.', foods: ['nut', 'root'], says: 'Under the third plank, wrapped in a leaf, with a knot nobody taught it.' },
  { id: 'oldnet', corner: 'shore', name: 'Old Net', hint: 'It has caught a good deal of nothing.', foods: ['kelp', 'plum'], says: 'Nothing, nothing, a boot, nothing, and this.' },
  { id: 'mudflat', corner: 'shore', name: 'Harbour Mud', hint: 'It keeps what it is given. It may lend.', foods: ['root', 'kelp'], says: 'The mud gives it up with a noise that it will not explain.' },
  { id: 'hollowtree', corner: 'grove', name: 'Hollow Tree', hint: 'Somebody has been storing things, and has forgotten.', foods: ['nut', 'plum'], says: 'There is a shelf in there. There is also a very small sign: "Mine".' },
  { id: 'bush', corner: 'grove', name: 'Plum Bush', hint: 'The low branches are already bare.', foods: ['plum', 'plum'], says: 'The best ones are at the back, as usual, behind the thorns.' },
  { id: 'stonering', corner: 'grove', name: 'Stone Ring', hint: 'Seven stones. Eight, in the evening.', foods: ['root', 'mint'], says: 'The eighth one gets up and leaves. It was sitting on something.' },
  { id: 'echopool', corner: 'cave', name: 'Echo Pool', hint: 'It answers, but not always the thing you said.', foods: ['mint', 'kelp'], says: 'You say hello. The pool says "hello, here you are", and here you are.' },
  { id: 'crystals', corner: 'cave', name: 'Glass Shelf', hint: 'It hums when somebody is cheerful.', foods: ['mint', 'nut'], says: 'Your Familiar hums at it. It hums back, and something drops off the end.' },
  { id: 'crabpot', corner: 'jetty', name: 'Crab Pot', hint: 'The crab has the key.', foods: ['kelp', 'nut'], says: 'The crab lets itself out, bows, and leaves the rent.' },
  { id: 'lanternpost', corner: 'jetty', name: 'Lantern Post', hint: 'Moths have opinions about this one.', foods: ['plum', 'root'], says: 'Tied to the post, for whoever is out late. Today that is you.' },
];
export const findSpot = (id: string) => SPOTS.find((spot) => spot.id === id);
export const CREW_ROOM = 6;

// Looked at on the first morning
export const LANDMARKS: Record<string, string> = {
  boat: 'Your boat. It has a hole in it the size of a cat, and a cat looking out of it.',
  bell: 'A bell with no rope. It rings anyway, once, when you look at it.',
  prints: 'Footprints, small ones, in sets of four, two and one. They all stop just before you.',
  bottle: 'A bottle with a letter in it. The letter says "Not yet", and nothing else.',
};
export const LANDMARKS_NEEDED = 3;
