import { CHEAPER_RANKS, PASSIVE_GROWS } from './mastery.js';

export const STEADY_GROWS = 0.1;
export const PRACTISED_GROWS = 0.06;
// What the third, fourth and fifth star open, beside more levels
export const STAR_RUNGS = [
  { star: 3, name: 'Steady', text: 'Its role passive is a tenth stronger' },
  { star: 4, name: 'Practised', text: `Its ultimate is ${PRACTISED_GROWS * 100}% stronger` },
  { star: 5, name: 'Radiant', text: 'It shines, and the first wait for its signature is one round shorter' },
];
const [STEADY, PRACTISED, RADIANT] = STAR_RUNGS.map(({ star }) => star) as [number, number, number];
const OLD_TRICKS = 2, SECOND_NATURE = 3, HOUSE_CREST = 5;

export const ranksCheaperBy = (mastery: number) => (mastery >= OLD_TRICKS ? CHEAPER_RANKS : 0);

// Shares on top of the role passive
export const passiveGrowth = (star: number, mastery: number) => (star >= STEADY ? STEADY_GROWS : 0) + (mastery >= SECOND_NATURE ? PASSIVE_GROWS : 0);
export const ultimateGrowth = (star: number) => (star >= PRACTISED ? PRACTISED_GROWS : 0);
export function perksOf(star: number, mastery = 0): { passive?: number; ultimate?: number; radiant?: true; crest?: true } {
  const [passive, ultimate] = [passiveGrowth(star, mastery), ultimateGrowth(star)];
  return { ...(passive && { passive }), ...(ultimate && { ultimate }), ...(star >= RADIANT && { radiant: true }), ...(mastery >= HOUSE_CREST && { crest: true }) };
}
