import type { PlaceId, StoryLine } from '@hollowtide/contracts';
import { tell } from '../cast.js';

// Arrival is told on the first visit, a find once a day at most
export interface HollowTale { arrival: StoryLine[]; finds: string[] }
// STAND-IN: more finds are on the way
export const HOLLOW_TALES: Record<PlaceId, HollowTale> = {
  glade: {
    arrival: [tell('Reeds, a hollow tree, and a spiral that somebody cut into it a very long time ago. Something in there is listening back.')],
    finds: ['A treat somebody hid between the roots, and forgot.'],
  },
  stair: {
    arrival: [tell('A stair of black stone winds down into clear black water. The lamps on it are still lit, all the way to where you cannot see any more.')],
    finds: ['A lamp that burns under water. Next to it, something wrapped in leaves.'],
  },
  orrery: {
    arrival: [tell('Brass rings turn slowly above you, though nothing turns them. Through the crack in the dome falls a star, about once a minute.')],
    finds: ['One of the small stars has cooled down enough to be picked up.'],
  },
};
