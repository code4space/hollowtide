import type { ProgramId } from '@hollowtide/contracts';

// One line for whoever comes home
export interface MillTale { done: string[]; early: string[] }
// STAND-IN: more of them are on the way
export const MILL_TALES: Record<ProgramId, MillTale> = {
  wheel: { done: ['It turned the wheel all the way round, and then some.'], early: ['It comes at once, and looks back at the wheel twice.'] },
  errands: { done: ['Everything was delivered, most of it to the right door.'], early: ['It comes back with half a list and no regrets.'] },
  songs: { done: ['It knows a verse now that nobody taught it.'], early: ['It hums the rest on the way home.'] },
};
export const READ_LINES: string[] = ['It listens to every word, and asks for the part with the storm again.'];
