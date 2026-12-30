import { createHash } from 'node:crypto';
import type { CareAct, MoodId } from '@hollowtide/contracts';
import { WISHES_A_DAY, type CareLog } from '../../content/affinity.js';
import type { Companion } from '../../content/companions.js';
import { MOODS, NATURES } from '../../content/natures.js';
import { roll, type RngHolder } from '../../engine/rng.js';
import type { Period } from '../journal/calendar.js';

const HOUR = 3_600_000;
const MOOD_LASTS = 3 * HOUR;
const FIGHT_LINGERS = HOUR / 2;
const CONTENT_ALWAYS = 1;

// The same answer for the same words
export const luckOf = (...words: (string | number)[]): RngHolder => ({ rng: createHash('sha256').update(words.join(':')).digest().readInt32LE(0) });

export function draw<T>(rng: RngHolder, weights: readonly (readonly [T, number])[]): T {
  let at = roll(rng) * weights.reduce((sum, [, weight]) => sum + weight, 0);
  return (weights.find(([, weight]) => (at -= weight) < 0) ?? weights.at(-1)!)[0];
}

interface Feeling { id: string; care: CareLog }
export function moodOf({ id, care }: Feeling, { nature }: Pick<Companion, 'nature'>, now: Date): MoodId {
  const { fight } = care;
  if (fight && now.getTime() - fight.at < FIGHT_LINGERS) return fight.won ? 'proud' : 'shaken';
  const { content = 0, ...moods } = NATURES[nature].moods;
  const weights = Object.entries({ ...moods, content: content + CONTENT_ALWAYS }) as [MoodId, number][];
  return draw(luckOf(id, Math.floor(now.getTime() / MOOD_LASTS)), weights);
}

const ACTS: CareAct[] = ['pet', 'feed', 'play', 'talk', 'rest', 'gift', 'practise'];
// Never asks for what it dislikes
export function wishesOf(id: string, { nature, loves, dislikes }: Pick<Companion, 'nature' | 'loves' | 'dislikes'>, { id: day }: Period): CareAct[] {
  const rng = luckOf(id, day, 'wishes');
  const wishes: CareAct[] = [];
  while (wishes.length < WISHES_A_DAY) {
    const open = ACTS.filter((act) => act !== dislikes && !wishes.includes(act));
    wishes.push(draw(rng, open.map((act) => [act, 1 + (NATURES[nature].wants.includes(act) ? 2 : 0) + (act === loves ? 1 : 0)] as const)));
  }
  return wishes;
}
export const suits = (mood: MoodId, act: CareAct) => MOODS[mood].suits.includes(act);
