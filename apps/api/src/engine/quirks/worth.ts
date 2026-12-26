import type { QuirkId } from '@hollowtide/contracts';
import { COWARD, HOARDER, HOTHEAD, RINGLEADER } from '../../content/quirks.js';
import type { Plan } from '../effects/kinds.js';
import { PER_MOMENTUM } from '../foresight.js';
import { mates } from '../rules.js';
import type { Unit } from '../types.js';
import { isAwake } from './read.js';

interface Blow { damage: number; fells: boolean; breaks: boolean }
type Gain = (plan: Plan, foe: Unit, blow: Blow, count: number) => number;
const calmer = (count: number) => 1 - 1 / (1 + count * HOTHEAD.each);
// What a blow is worth beyond its damage, because of a habit
const GAINS: Partial<Record<QuirkId, Gain>> = {
  // Every bit brings its end closer
  ringleader: ({ state, sight }, foe, { damage }) =>
    (isAwake(foe) ? sight.share(foe, Math.min(damage, foe.hp)) * mates(state, foe).length * RINGLEADER.louder * 0.6 : 0),
  hothead: ({ state, sight }, foe, { fells }, count) =>
    (fells || foe.hitIn === state.round ? 0 : sight.output(foe) * (calmer(count) + calmer(1) * 0.6)),
  // Gone now, or back with fresh health
  coward: ({ state, sight }, foe, { fells, breaks }) =>
    ((fells || breaks) && foe.hp < foe.maxHp * COWARD.below && mates(state, foe).length ? sight.share(foe, foe.maxHp * COWARD.heals) * 0.5 : 0),
  hoarder: ({ sight }, foe, { damage, fells, breaks }, count) =>
    sight.share(foe, Math.min(damage, foe.hp)) * (count / HOARDER.bursts) * 0.35 + (fells || breaks ? count * PER_MOMENTUM * 1.6 : 0),
};
export const quirkGain = (plan: Plan, foe: Unit, blow: Blow): number =>
  (foe.quirk ? GAINS[foe.quirk.id]?.(plan, foe, blow, foe.quirk.count) ?? 0 : 0);
