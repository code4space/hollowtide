import { createHash } from 'node:crypto';
import { DAILY, DAILY_EASY, WEEKLY, WEEKLY_BIG } from '../../content/goals/rotating.js';
import type { Goal } from '../../content/goals.js';
import type { Period } from './calendar.js';

const rankOf = (round: number, { id }: Goal) => createHash('sha256').update(`${round}:${id}`).digest('hex');
function shuffled(deck: Goal[], round: number): Goal[] {
  const ranks = new Map(deck.map((goal) => [goal, rankOf(round, goal)]));
  return [...deck].sort((a, b) => (ranks.get(a)! < ranks.get(b)! ? -1 : 1));
}

// Dealt like cards, needs three hands
export function deal(deck: Goal[], size: number, turn: number): Goal[] {
  const hands = Math.floor(deck.length / size);
  const round = Math.floor(turn / hands);
  const orderOf = (nth: number) => shuffled(deck, nth).slice(0, hands * size);
  const justPlayed = orderOf(round - 1).slice(-size);
  const cards = orderOf(round);
  const lastHand = cards.splice(-size);
  const rested = [...cards.filter((goal) => !justPlayed.includes(goal)), ...cards.filter((goal) => justPlayed.includes(goal)), ...lastHand];
  const start = (turn % hands) * size;
  return rested.slice(start, start + size);
}

export const dailiesOf = ({ index }: Period) => [...deal(DAILY_EASY, 1, index), ...deal(DAILY, 2, index)];
export const weekliesOf = ({ index }: Period) => [...deal(WEEKLY_BIG, 1, index), ...deal(WEEKLY, 2, index)];
