import type { CareAct, CareOutcome, MoodId, Tastes, Treat } from '@hollowtide/contracts';
import { AFFINITY, FRIENDLY, rankOf, type CareLog } from '../../content/affinity.js';
import type { Companion } from '../../content/companions.js';
import { NATURES } from '../../content/natures.js';
import { FOODS, isFood } from '../../content/treats.js';
import { suits } from './mood.js';

export interface Asked {
  act: CareAct; item?: Treat; companion: Companion; affinity: number; care: CareLog; mood: MoodId;
  wishes: readonly CareAct[]; favours: readonly CareAct[];
}
export interface Reaction { outcome: CareOutcome; text: string; gained: number; wish: boolean; learned: (keyof Tastes)[]; care: CareLog }

// A shy one is not to be grabbed
const TOO_CLOSE: CareAct[] = ['pet', 'play'];
const isTooSoon = ({ act, companion, affinity }: Asked) => companion.nature === 'shy' && rankOf(affinity) < FRIENDLY && TOO_CLOSE.includes(act);
const isFavourite = ({ item, companion }: Asked) => item !== undefined && (item === companion.food || item === companion.gift);

function outcomeOf(asked: Asked): CareOutcome {
  const { act, companion, care } = asked;
  // The right present wins over anybody
  if (isFavourite(asked)) return 'loved';
  if (act === companion.dislikes) return 'disliked';
  if (isTooSoon(asked)) return 'shy';
  if (care.today?.includes(act)) return 'bored';
  return act === companion.loves ? 'loved' : 'liked';
}

function lessonOf(asked: Asked, outcome: CareOutcome): keyof Tastes | null {
  const { act, item, companion } = asked;
  if (outcome === 'disliked') return 'dislikes';
  if (item === companion.food) return 'food';
  if (item === companion.gift) return 'gift';
  return act === companion.loves && outcome === 'loved' ? 'loves' : null;
}

function pointsFor({ act, care, mood, favours }: Asked, outcome: CareOutcome, wish: boolean): number {
  if (outcome === 'disliked' || care.today?.includes(act)) return 0;
  if (outcome === 'shy') return AFFINITY.warming;
  return (outcome === 'loved' ? AFFINITY.loved : AFFINITY.care) + (suits(mood, act) ? AFFINITY.suitsMood : 0)
    + (favours.includes(act) ? AFFINITY.favoured : 0) + (wish ? AFFINITY.wish : 0);
}

const TEXTS: Record<CareOutcome, (asked: Asked) => string> = {
  loved: ({ companion, act }) => companion.acts[act], liked: ({ companion, act }) => companion.acts[act],
  shy: ({ companion }) => companion.refuses, disliked: ({ companion }) => companion.refuses,
  bored: ({ companion }) => NATURES[companion.nature].bored,
};
const added = <T>(list: T[] | undefined, value: T) => [...new Set([...(list ?? []), value])];
const plusOne = <K extends string>(counts: Partial<Record<K, number>> | undefined, key: K) => ({ ...counts, [key]: (counts?.[key] ?? 0) + 1 });

export function reactTo(asked: Asked): Reaction {
  const { act, item, care, wishes } = asked;
  const outcome = outcomeOf(asked);
  const wish = wishes.includes(act) && !care.granted?.includes(act) && !care.today?.includes(act) && outcome !== 'shy';
  const lesson = lessonOf(asked, outcome);
  const learned = lesson && !care.learned?.includes(lesson) ? [lesson] : [];
  return {
    outcome, wish, learned, text: TEXTS[outcome](asked), gained: pointsFor(asked, outcome, wish),
    care: {
      ...care, today: added(care.today, act), granted: wish ? added(care.granted, act) : care.granted, acts: plusOne(care.acts, act),
      days: care.today?.includes(act) ? care.days : plusOne(care.days, act),
      fed: item && isFood(item) ? plusOne(care.fed, FOODS[item].taste) : care.fed, learned: lesson ? added(care.learned, lesson) : care.learned,
    },
  };
}
