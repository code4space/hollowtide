import { RESOLVE } from '../content/captain.js';
import type { BattleState, Captain, Scene, Side } from './types.js';

export const captainOf = ({ captains }: BattleState, side: Side): Captain | null => captains?.[side] ?? null;

export function addResolve({ state, events }: Scene, side: Side, amount: number) {
  const captain = captainOf(state, side);
  if (!captain) return;
  const value = Math.max(0, Math.min(RESOLVE.most, captain.resolve + amount));
  if (value === captain.resolve) return;
  captain.resolve = value;
  events.push({ t: 'resolve', side, value });
}
