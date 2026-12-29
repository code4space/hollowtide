import { eq } from 'drizzle-orm';
import type { BattleRewards } from '@hollowtide/contracts';
import { ECHOES } from '../../content/mastery.js';
import { getSpecies } from '../../content/species.js';
import type { Tx } from '../../db/client.js';
import { creatures, type CreatureRow, type Trial, type Trials } from '../../db/schema.js';
import type { BattleState } from '../../engine/types.js';
import { vowKept, vowTip, vowView } from '../../engine/vow.js';
import { count } from '../journal/counters.js';
import { canEvolve, familyOf, loadDeeds } from './evolution.js';
import { gainEchoes } from './mastery.js';

type Told = Pick<BattleRewards, 'trial' | 'stirring'>;

interface Ending { name: string; first: boolean; forfeited: boolean }
export function outcomeText(state: BattleState, { name, first, forfeited }: Ending): string {
  if (forfeited) return `You called ${name} back from the water, and it came at once. ${vowTip(state)}`;
  if (state.winner !== 0) return `${vowView(state)!.text} ${name} would like to try again, whenever you like.`;
  if (!vowKept(state)) return `Won, but not in the way it was promised. ${vowView(state)!.text}`;
  return first
    ? `The reflection looks at ${name} for a long time, and steps aside. What is behind it is not water.`
    : `The reflection knows ${name} by now. It bows, and steps aside again.`;
}
const afterTry = ({ trials }: CreatureRow, target: number, passed: boolean): Trials => {
  const before = trials[target] ?? { tries: 0, passed: false };
  return { ...trials, [target]: { tries: before.tries + 1, passed: before.passed || passed } };
};

// Nothing is won here but the right to change
export async function settleTrial(tx: Tx, playerId: string, { creatureId, target }: Trial, state: BattleState, forfeited: boolean): Promise<Told> {
  const [row] = await tx.select().from(creatures).where(eq(creatures.id, creatureId));
  const { name } = getSpecies(row!.speciesId);
  const [kept, before] = [vowKept(state), row!.trials[target]?.passed ?? false];
  const first = kept && !before;
  const [saved] = await tx.update(creatures).set({ trials: afterTry(row!, target, kept) }).where(eq(creatures.id, creatureId)).returning();
  if (first) {
    await gainEchoes(tx, playerId, familyOf(row!), ECHOES.trial);
    await count(tx, playerId, { trialsPassed: 1 });
  }
  const stirs = first && canEvolve(saved!, await loadDeeds(tx, playerId));
  return {
    trial: { creatureId, name, into: getSpecies(target).name, passed: kept, kept, text: outcomeText(state, { name, first, forfeited }) },
    stirring: stirs ? [{ id: creatureId, name }] : [],
  };
}
