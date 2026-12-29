import type { WeatherId } from '@hollowtide/contracts';
import { REACTION_MOMENTUM, REACTIONS, type ReactionDef } from '../../../content/reactions.js';
import type { Cue } from '../../../content/set-up.js';
import { WEATHERS } from '../../../content/weather.js';
import { PER_MOMENTUM } from '../../../engine/foresight.js';
import { callsFor, CUES } from '../team.js';
import type { Reading } from './reading.js';

export type LinkDef = { kind: 'reaction'; id: ReactionDef['id']; reaction: ReactionDef } | { kind: 'gain'; id: Cue } | { kind: 'weather'; id: WeatherId } | { kind: 'drawn'; id: 'drawn' };
// Everything one can do that another makes more of
export const LINKS: LinkDef[] = [
  ...Object.values(REACTIONS).map((reaction): LinkDef => ({ kind: 'reaction', id: reaction.id, reaction })),
  ...CUES.map((id): LinkDef => ({ kind: 'gain', id })),
  ...(Object.keys(WEATHERS) as WeatherId[]).map((id): LinkDef => ({ kind: 'weather', id })),
  { kind: 'drawn', id: 'drawn' },
];

// Brings is how often each turn, takes the damage it makes of that
export interface Tie { brings: number; rate: number; takes: number }
// How long each of them is there, once somebody brings it
const STAYS = { cue: 2, most: 0.9, weather: 0.75 };
const TIMELY = 0.8;

const drawsOf = ({ moves }: Reading) => moves.reduce((sum, { worth, rate }) => sum + (worth.draw ? rate : 0), 0);
function tieOf(link: LinkDef, member: Reading): Tie {
  if (link.kind === 'reaction') {
    const { rate = 0, damage = 0 } = member.hits[link.reaction.trigger] ?? {};
    return { brings: member.leaves[link.reaction.status] ?? 0, rate, takes: damage };
  }
  const takes = member.gains()[link.id] ?? 0;
  if (link.kind === 'gain') return { brings: member.leaves[link.id] ?? 0, rate: 0, takes };
  return { brings: link.kind === 'drawn' ? drawsOf(member) : Number(callsFor(link.id, member.setup)), rate: 0, takes };
}
export const tiesOf = (member: Reading): Tie[] => LINKS.map((link) => tieOf(link, member));

// Extra damage of a round, in shares of a health bar
export function worthOf(link: LinkDef, { brings, rate, takes }: Tie): number {
  if (!brings || !takes) return 0;
  switch (link.kind) {
    case 'reaction': return Math.min(brings, rate) * TIMELY * ((takes / rate) * link.reaction.more + REACTION_MOMENTUM * PER_MOMENTUM);
    case 'gain': return takes * Math.min(STAYS.most, brings * STAYS.cue);
    case 'drawn': return takes * Math.min(STAYS.most, brings);
    case 'weather': return takes * STAYS.weather;
  }
}
