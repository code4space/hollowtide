import type { QuirkId, QuirkKind, Role } from '@hollowtide/contracts';

export interface QuirkDef extends QuirkKind {
  // Level of the foes from which it turns up
  from: number;
  // Whom it comes naturally to, best first
  suits: Role[];
  // Means nothing to somebody alone
  crowd?: true;
}

export const RINGLEADER = { louder: 0.35 };
export const HOTHEAD = { each: 0.35, most: 3 };
export const BODYGUARD = { open: 0.4, every: 2 };
export const COWARD = { below: 0.45, heals: 0.3 };
export const HOARDER = { each: 15, bursts: 45 };
export const COPYCAT = { share: 0.5 };

const percent = (share: number) => `${Math.round(share * 100)}%`;
const QUIRK_LIST: QuirkDef[] = [
  {
    id: 'hothead', name: 'Hothead', from: 5, suits: ['Combat', 'Tanker', 'Support'],
    text: `Hits ${percent(HOTHEAD.each)} harder for each round that nobody touches it, up to ${percent(HOTHEAD.each * HOTHEAD.most)}`,
    answer: 'Any hit cools it down, even a small one',
  },
  {
    id: 'ringleader', name: 'Ringleader', from: 7, suits: ['Support', 'Combat', 'Tanker'], crowd: true,
    text: `While it stands, the others hit ${percent(RINGLEADER.louder)} harder`,
    answer: 'Fell it first. Nobody listens to it while it is Broken or asleep',
  },
  {
    id: 'bodyguard', name: 'Bodyguard', from: 11, suits: ['Tanker'], crowd: true,
    text: `Every other round it takes a blow meant for somebody else, and then takes ${percent(BODYGUARD.open)} more until the round ends`,
    answer: 'Let it catch something small, then hit it hard. Or hit all of them at once',
  },
  {
    id: 'coward', name: 'Coward', from: 12, suits: ['Support', 'Combat'], crowd: true,
    text: `Below ${percent(COWARD.below)} HP it runs behind the others and restores ${percent(COWARD.heals)} HP`,
    answer: 'Finish it before its turn comes. A Broken one cannot run',
  },
  {
    id: 'hoarder', name: 'Hoarder', from: 20, suits: ['Tanker', 'Support', 'Combat'],
    text: `Puts ${HOARDER.each} Momentum aside each round, and throws it all in at ${HOARDER.bursts}`,
    answer: 'Break its Guard or fell it, and everything it saved is yours',
  },
  {
    id: 'copycat', name: 'Copycat', from: 28, suits: ['Support', 'Combat', 'Tanker'],
    text: `After its own move it repeats the last skill your team used, at ${percent(COPYCAT.share)}`,
    answer: 'Let an Attack or a Guard be the last thing before its turn',
  },
];
export const QUIRKS = Object.fromEntries(QUIRK_LIST.map((quirk) => [quirk.id, quirk])) as Record<QuirkId, QuirkDef>;
export const QUIRK_IDS = QUIRK_LIST.map(({ id }) => id);
export const quirkKind = (id: QuirkId): QuirkKind => {
  const { name, text, answer } = QUIRKS[id];
  return { id, name, text, answer };
};
