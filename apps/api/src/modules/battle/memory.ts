import type { WeatherId } from '@hollowtide/contracts';
import { LONG_BATTLE, WEATHER_MEMORY, type Memories, type MemoryKey } from '../../content/memories.js';
import type { BattleState } from '../../engine/types.js';
import { featsOf } from './feats.js';

function victoryOf({ units, round }: BattleState, unitId: string, weather: WeatherId | null): Memories {
  const team = units.filter(({ side }) => side === 0);
  const standing = team.filter(({ hp }) => hp > 0);
  const alone = team.length > 1 && standing.length === 1 && standing[0]!.id === unitId;
  const sky = weather && WEATHER_MEMORY[weather];
  return { wins: 1, long: Number(round >= LONG_BATTLE), lastStanding: Number(alone), ...(sky ? { [sky]: 1 } : {}) };
}

export function memoriesOf(state: BattleState, unitId: string, weather: WeatherId | null): Memories {
  const { knockouts, guards, healed, struck, poisoned, slept, chilled, reactions } = featsOf(state, unitId);
  return { knockouts, guards, healed, struck, poisoned, slept, chilled, reactions, ...(state.winner === 0 ? victoryOf(state, unitId, weather) : {}) };
}

export function remember(old: Memories, fresh: Memories): Memories {
  const all = { ...old };
  for (const [key, amount] of Object.entries(fresh) as [MemoryKey, number][]) if (amount > 0) all[key] = (all[key] ?? 0) + amount;
  return all;
}
