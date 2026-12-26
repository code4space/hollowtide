import type { SleeperDef } from '../../src/content/sleepers/types.js';

export const MOVE_WORDS = /\S+ \S+/;
// Everything a player may read about one
export const spoken = ({ phases, moves, feats, notes, before, after, endText, epithet, place }: SleeperDef): string[] => [
  endText, epithet, place, ...phases.flatMap(({ name, text, says }) => [name, text, says]), ...[...before, ...after].map(({ text }) => text),
  ...Object.values(moves).flatMap(({ answer, tell, skill: { name, description } }) => [answer, name, description, ...(tell ? [tell.text, tell.stopped] : [])]),
  ...feats.flatMap(({ name, text }) => [name, text]), ...notes.flatMap(({ hint, text }) => [hint, text]),
];
