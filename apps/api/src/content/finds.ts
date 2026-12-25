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

export const FINDS: Find[] = [];
export const findNamed = (id: string) => FINDS.find((find) => find.id === id);
