import { DUEL_ROUNDS, MISSES_ALLOWED } from '../../content/duels.js';
import { titleName } from '../../content/titles.js';
import type { DuelistView, DuelStep, DuelView } from '@hollowtide/contracts';
import type { PlayerRow } from '../../db/schema.js';
import { foeOf } from '../../engine/rules.js';
import type { BattleState, Side } from '../../engine/types.js';
import { battleView, eventsFor } from '../../engine/view.js';
import { flagNamed } from '../deep/progress.js';
import type { Match, Played } from './match.js';

export const duelist = ({ username, titleId, flag, rating }: { username: string; titleId: string | null; flag: PlayerRow['flag']; rating: number }): DuelistView =>
  ({ username, title: titleName(titleId), flag: flagNamed(flag), rating });
const boardOf = ({ duel: { id, version }, seats }: Match, state: BattleState, side: Side) =>
  battleView(state, side, { id, version, mode: 'duel', rewards: seats[side].rewards, islandId: null });

export function duelView(match: Match, side: Side, opponentAway: number | null): DuelView {
  const { duel, seats } = match;
  const { id, kind, counted, ending } = duel;
  const mine = seats[side];
  return {
    id, kind, counted, battle: boardOf(match, duel.state, side), roundLimit: DUEL_ROUNDS, you: duelist(mine), opponent: duelist(seats[foeOf(side)]),
    turnLeft: ending ? null : Math.max(0, duel.turnEndsAt.getTime() - Date.now()), missesLeft: MISSES_ALLOWED - mine.misses,
    opponentAway: ending ? null : opponentAway, result: ending && { ending, ratingChange: mine.ratingChange },
  };
}

export const stepView = (played: Played, side: Side, opponentAway: number | null): DuelStep => ({
  duel: duelView(played, side, opponentAway), events: eventsFor(played.events, side), missed: played.missed === null ? null : played.missed === side ? 0 : 1,
  ...(played.opening ? { opening: boardOf(played, played.opening, side) } : {}),
});
