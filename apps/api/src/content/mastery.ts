import type { MasteryGift, MasteryRank, MasteryView } from '@hollowtide/contracts';

export interface FamilyMarks { echoes: number; earned: number }
export const NO_MARKS: FamilyMarks = { echoes: 0, earned: 0 };

export const ECHOES = { duplicate: 2, raised: 3, trial: 2, bondRank: 1, songs: 1 };
export const ECHO_SOURCES = [
  'Meet and befriend its kind again', 'Raise it to its next form', 'Pass its trial', 'Grow closer to it, one for each affinity rank', 'Let it sing the Old Songs at the Tide Mill',
];
export const MASTERY_NAMES: Record<MasteryRank, string> = { 0: 'Stranger', 1: 'Familiar Face', 2: 'Old Tricks', 3: 'Second Nature', 4: 'Quick Study', 5: 'House Crest' };
export const MASTERY_AT: [rank: MasteryRank, at: number, text: string][] = [
  [1, 2, 'Rings of this family glow 10% wider'],
  [2, 5, 'Ability ranks cost a fifth less dust'],
  [3, 9, 'Its role passive is a fifth stronger'],
  [4, 14, 'Learns 25% faster everywhere'],
  [5, 20, 'A crest on its card, and 10 Momentum at the start of a fight, once for each team'],
];
export const WIDER_RINGS = 0.1;
export const CHEAPER_RANKS = 0.2;
export const PASSIVE_GROWS = 0.2;
export const FASTER_LEARNING = 0.25;
export const CREST_MOMENTUM = 10;

export const masteryRank = ({ earned }: FamilyMarks): MasteryRank => MASTERY_AT.findLast(([, at]) => earned >= at)?.[0] ?? 0;
export const masteryGifts = (marks: FamilyMarks): MasteryGift[] => MASTERY_AT.map(([rank, at, text]) => ({ rank, at, text, name: MASTERY_NAMES[rank], reached: marks.earned >= at }));
// Everywhere: in fights, at the mill and over a book
export const learningOf = (marks: FamilyMarks) => (masteryRank(marks) >= 4 ? 1 + FASTER_LEARNING : 1);
export function masteryView(family: number, marks: FamilyMarks): MasteryView {
  const rank = masteryRank(marks);
  return {
    family, rank, name: MASTERY_NAMES[rank], echoes: marks.echoes, earned: marks.earned,
    next: MASTERY_AT.find(([, at]) => marks.earned < at)?.[1] ?? null, gifts: masteryGifts(marks), sources: ECHO_SOURCES,
  };
}
