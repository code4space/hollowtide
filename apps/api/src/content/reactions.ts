import type { Element, ReactionId, StatusKind } from '@hollowtide/contracts';

export interface ReactionDef { id: ReactionId; name: string; status: StatusKind; trigger: Element; description: string; more: number }
const reaction = (id: ReactionId, name: string, status: StatusKind, trigger: Element, more: number, description: string): ReactionDef => ({ id, name, status, trigger, more, description });

export const REACTION_MOMENTUM = 20;
export const SPLASH_OF_CONDUCT = 0.5;
export const REACTIONS: Record<StatusKind, ReactionDef> = {
  burn: reaction('wildfire', 'Wildfire', 'burn', 'gale', 0.8, '80% more damage. The burn stays, and jumps to the other foes'),
  chill: reaction('shatter', 'Shatter', 'chill', 'stone', 1, 'Double damage and 1 more Guard chipped'),
  shock: reaction('conduct', 'Conduct', 'shock', 'tide', 0.35, '35% more damage, and half of it also hits the other foes'),
  poison: reaction('flashpoint', 'Flashpoint', 'poison', 'ember', 1.3, '130% more damage, and the poison that is left goes off at once'),
  sleep: reaction('rudeAwakening', 'Rude Awakening', 'sleep', 'lumen', 1, 'Double damage, and the target is Marked'),
};
