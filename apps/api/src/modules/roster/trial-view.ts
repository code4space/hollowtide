import type { FoesView, TrialView } from '@hollowtide/contracts';
import { rankOf, RANKS } from '../../content/affinity.js';
import type { EvolutionPath } from '../../content/evolutions.js';
import { trialTaleOf } from '../../content/tales/trials.js';
import { trialOf, VOWS, type TrialDef } from '../../content/trials.js';
import type { CreatureRow } from '../../db/schema.js';

// Bold ones may look before they are ready
const LEVELS_EARLY = 5;
const triesAt = ({ trials }: Pick<CreatureRow, 'trials'>, into: number) => trials[into] ?? { tries: 0, passed: false };
export const hasPassed = (row: Pick<CreatureRow, 'trials'>, into: number) => triesAt(row, into).passed;

// Null once it may be tried
export function trialLock({ needs }: EvolutionPath, { level, affinity }: Pick<CreatureRow, 'level' | 'affinity'>): string | null {
  const asked = (kind: 'level' | 'bond') => needs.find((need) => need.kind === kind)?.target ?? 0;
  const from = asked('level') - LEVELS_EARLY;
  if (level < from) return `Reach level ${from}`;
  return rankOf(affinity) < asked('bond') ? `Become ${RANKS[asked('bond')]!.name} with it` : null;
}
const foesOf = ({ into, beside }: TrialDef): FoesView => {
  const all = [into, ...beside];
  return { count: all.length, elements: [...new Set(all.flatMap(({ elements }) => elements))] };
};
export function trialView(path: EvolutionPath, row: CreatureRow): TrialView | null {
  const trial = trialOf(path.to.id);
  if (!trial) return null;
  return { ...trialTaleOf(path.to.name), vow: VOWS[trial.vow], level: trial.level, foes: foesOf(trial), ...triesAt(row, path.to.id), opensWith: trialLock(path, row) };
}
