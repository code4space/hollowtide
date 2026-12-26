import type { QuirkId, QuirkView } from '@hollowtide/contracts';
import { BODYGUARD, COPYCAT, COWARD, HOARDER, HOTHEAD, quirkKind, RINGLEADER } from '../../content/quirks.js';
import { skillsFor } from '../../content/skills.js';
import { conditionOf, mates, unitOf } from '../rules.js';
import type { BattleState, Quirk, Unit } from '../types.js';

export const quirkOf = (unit: Unit, id: QuirkId): Quirk | undefined => (unit.quirk?.id === id ? unit.quirk : undefined);
// Nobody keeps a habit up while Broken or asleep
export const isAwake = (unit: Unit) => unit.hp > 0 && !unit.broken && unit.status?.kind !== 'sleep' && !conditionOf(unit, 'tipped');
const keeps = (id: QuirkId) => (unit: Unit) => unit.quirk?.id === id && isAwake(unit);

export const leaderOf = (state: BattleState, unit: Unit) => mates(state, unit).find(keeps('ringleader'));
// What habits add to every blow of this unit
export const quirkFactor = (state: BattleState, unit: Unit) =>
  (leaderOf(state, unit) ? 1 + RINGLEADER.louder : 1) * (1 + HOTHEAD.each * (quirkOf(unit, 'hothead')?.count ?? 0));

// Off balance from the blow after the one it caught
export const quirkTakes = (target: Unit) => 1 + (quirkOf(target, 'bodyguard')?.count ? BODYGUARD.open : 0);
const isRested = ({ round }: BattleState, quirk: Quirk) => !quirk.round || round - quirk.round >= BODYGUARD.every;
// For anybody but itself
export const stepsIn = (state: BattleState, target: Unit): Unit | undefined =>
  state.units.find((unit) => unit.side === target.side && unit !== target && keeps('bodyguard')(unit) && isRested(state, unit.quirk!));

const PAUSE = 2;
export const runsAway = (state: BattleState, unit: Unit) =>
  keeps('coward')(unit) && unit.hp < unit.maxHp * COWARD.below && state.round - unit.quirk!.round >= PAUSE && mates(state, unit).some(({ hidden }) => !hidden);

export function overheard(state: BattleState, { heard }: Quirk) {
  const by = unitOf(state, heard?.by);
  const skill = by && skillsFor(by).find(({ id }) => id === heard!.skill);
  return skill ? { by, skill, rank: by.skills.find(({ id }) => id === skill.id)?.rank ?? 1 } : null;
}

const percent = (share: number) => `${Math.round(share * 100)}%`;
const NOW: Record<QuirkId, (state: BattleState, unit: Unit, quirk: Quirk) => string | null> = {
  ringleader: () => 'Urging the others on',
  bodyguard: (state, _, quirk) => (quirk.count ? `Off balance, takes ${percent(BODYGUARD.open)} more` : isRested(state, quirk) ? 'Ready to step in' : 'Catching its breath'),
  hothead: (_, __, { count }) => (count ? `Hits ${percent(count * HOTHEAD.each)} harder` : 'Still calm'),
  coward: (state, unit) => (unit.hidden ? 'Behind the others' : runsAway(state, unit) ? 'Looking for a way out' : null),
  hoarder: (_, __, { count }) => `${count} Momentum put aside`,
  copycat: (state, _, quirk) => {
    const last = overheard(state, quirk);
    return last ? `Will repeat ${last.skill.name}, at ${percent(COPYCAT.share)}` : 'Has nothing to repeat';
  },
};
const FULL: Partial<Record<QuirkId, number>> = { hothead: HOTHEAD.most, hoarder: HOARDER.bursts };
export function quirkView(state: BattleState, unit: Unit): QuirkView {
  const quirk = unit.quirk!;
  const [max, awake] = [FULL[quirk.id], isAwake(unit)];
  return { ...quirkKind(quirk.id), awake, now: awake ? NOW[quirk.id](state, unit, quirk) : unit.hp > 0 ? 'Not now' : null, gauge: max === undefined ? null : { value: quirk.count, max } };
}
// What a leader brings out in the others
export const auraOf = (state: BattleState, unit: Unit, output: (mate: Unit) => number) =>
  (keeps('ringleader')(unit) ? mates(state, unit).reduce((sum, mate) => sum + output(mate), 0) * (RINGLEADER.louder / (1 + RINGLEADER.louder)) : 0);
