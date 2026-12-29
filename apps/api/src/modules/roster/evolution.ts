import type { Balances, EvolutionNeedView, EvolutionPathView, PassiveView, Resource } from '@hollowtide/contracts';
import { KEEPSAKES } from '../../content/economy.js';
import { pathsOf, type EvolutionNeed, type EvolutionPath } from '../../content/evolutions.js';
import { RANKS, rankOf } from '../../content/affinity.js';
import { findNamed } from '../../content/finds.js';
import type { Facts } from '../../content/goals.js';
import { findIsland } from '../../content/islands.js';
import { MEMORY_TEXT } from '../../content/memories.js';
import { masteryRank } from '../../content/mastery.js';
import { passiveGrowth, perksOf } from '../../content/perks.js';
import { trained } from '../../content/ranks.js';
import { passiveOf, skillsFor, type SkillDef } from '../../content/skills.js';
import { speciesNamed, speciesView, youngest } from '../../content/species.js';
import { traitOf } from '../../content/traits.js';
import type { Db, Tx } from '../../db/client.js';
import type { CreatureRow } from '../../db/schema.js';
import { loadMarks, type Marks } from './mastery.js';
import { loadAway, type Away } from '../mill/away.js';
import { readBalances, type Amounts } from '../../economy/ledger.js';
import { creatureStats } from '../../engine/stats.js';
import { ultimateView } from '../../engine/view.js';
import { loadSnapshot } from '../journal/snapshot.js';

// What a player did, as far as evolutions care
export type Deeds = Pick<Facts, 'kin' | 'owned' | 'met' | 'towerBest' | 'secrets' | 'finished' | 'knowledge' | 'found'> & { balances: Balances; marks: Marks; away: Away };
export const loadDeeds = async (db: Db | Tx, playerId: string): Promise<Deeds> =>
  ({ ...(await loadSnapshot(db, playerId)).facts, balances: await readBalances(db, playerId), marks: await loadMarks(db, playerId), away: await loadAway(db, playerId) });

export interface Step { need: EvolutionNeed; progress: number; known: boolean; met: boolean }

const LEVELS_AHEAD = 5;
const written = (amount: number) => amount.toLocaleString('en-US');
const titled = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

function progressOf(need: EvolutionNeed, row: CreatureRow, deeds: Deeds): number {
  switch (need.kind) {
    case 'level': return row.level;
    case 'star': return row.star;
    case 'rank': return row.signatureSkillRank;
    case 'memory': return row.memories[need.memory] ?? 0;
    case 'dust': return deeds.balances.dust;
    case 'keepsake': return deeds.balances[need.keepsake];
    case 'kinds': return deeds.kin.filter(({ elements }) => elements.includes(need.element)).length;
    case 'friend': return Number(deeds.owned.some((species) => youngest(species) === speciesNamed(need.family)));
    case 'island': return Number(deeds.finished(need.island));
    case 'secrets': return deeds.secrets;
    case 'tower': return deeds.towerBest;
    case 'bond': return rankOf(row.affinity);
    case 'fed': return row.care.fed?.[need.taste] ?? 0;
    case 'find': return Number(deeds.found(need.find));
  }
}

// How far along a need stops being a riddle
function knownFrom({ kind, target }: EvolutionNeed): number {
  if (kind === 'level') return target - LEVELS_AHEAD;
  return kind === 'memory' ? target / 3 : target / 2;
}

export function textOf(need: EvolutionNeed): string {
  const amount = written(need.target);
  switch (need.kind) {
    case 'level': return `Reach level ${amount}`;
    case 'star': return `Reach ${amount} stars`;
    case 'rank': return `Raise its signature skill to rank ${amount}`;
    case 'memory': return MEMORY_TEXT[need.memory](amount);
    case 'dust': return `${amount} dust`;
    case 'keepsake': return `${amount} ${need.target === 1 ? KEEPSAKES[need.keepsake].name : KEEPSAKES[need.keepsake].many}`;
    case 'kinds': return `Befriend ${amount} kinds of ${titled(need.element)}`;
    case 'friend': return `Have a ${need.family} at your side`;
    case 'island': return `Finish ${findIsland(need.island)!.name}`;
    case 'secrets': return `Reach ${amount} hidden places`;
    case 'tower': return `Beat floor ${amount} of the Spire`;
    case 'bond': return `Become ${RANKS[need.target]!.name} with it`;
    case 'fed': return `Feed it something ${need.taste} ${amount} times`;
    case 'find': return `Bring it: ${findNamed(need.find)!.name}`;
  }
}

const costOf = (need: EvolutionNeed): Resource | null => (need.kind === 'dust' ? 'dust' : need.kind === 'keepsake' ? need.keepsake : null);

export function stepsOf(path: EvolutionPath, row: CreatureRow, deeds: Deeds): Step[] {
  const metBefore = deeds.met.has(path.to.id);
  return path.needs.map((need) => {
    const progress = progressOf(need, row, deeds);
    // Naming a friend could name a stranger
    const told = metBefore && need.kind !== 'friend';
    return { need, progress, met: progress >= need.target, known: told || progress >= knownFrom(need) };
  });
}
const isReady = (steps: Step[]) => steps.every(({ met }) => met);
export const canEvolve = (row: CreatureRow, deeds: Deeds) => pathsOf(row.speciesId).some((path) => isReady(stepsOf(path, row, deeds)));

// Prices come last, a lack of dust is no riddle
export const missingFrom = (steps: Step[]) => steps.find(({ need, met }) => !met && !costOf(need)) ?? steps.find(({ met }) => !met);
export const isPrice = ({ need, known }: Step) => known && costOf(need) !== null;
export const stepText = ({ need, known }: Step) => (known ? textOf(need) : need.hint);
export const priceOf = (steps: Step[]): Amounts =>
  Object.fromEntries(steps.flatMap(({ need }) => { const cost = costOf(need); return cost ? [[cost, -need.target]] : []; }));

const needView = (step: Step): EvolutionNeedView => {
  const { need, known, met, progress } = step;
  return {
    kind: need.kind, text: stepText(step), known, met,
    progress: known ? Math.min(progress, need.target) : 0, target: known ? need.target : 0, cost: known ? costOf(need) : null,
  };
};

const gift = ({ name, description }: Pick<SkillDef, 'name' | 'description'>): PassiveView => ({ name, description });
// Ranks, stars and mastery stay with it
function changesOf({ to }: EvolutionPath, row: CreatureRow, marks: Marks): EvolutionPathView['changes'] {
  const ranks = [row.roleSkillRank, row.elementSkillRank, row.signatureSkillRank];
  const skills = skillsFor(to).map((skill, i) => ({ ...trained(skill, ranks[i]!), rank: ranks[i]! }));
  const [knack, element, signature] = skills.map(gift) as [PassiveView, PassiveView, PassiveView];
  return {
    stats: creatureStats(to, row.level, row.star, row.temperament), role: to.role, trait: traitOf(to),
    passive: passiveOf(to.role, passiveGrowth(row.star, masteryRank(marks(youngest(to).id)))),
    knack, element, signature, ultimate: gift(ultimateView({ ...to, skills, perks: perksOf(row.star) })),
  };
}

export const evolutionViews = (row: CreatureRow, deeds: Deeds): EvolutionPathView[] => pathsOf(row.speciesId).map((path) => {
  const steps = stepsOf(path, row, deeds);
  const ready = isReady(steps);
  const shown = ready || deeds.met.has(path.to.id);
  return {
    speciesId: path.to.id, species: shown ? speciesView(path.to) : null, whisper: path.whisper, needs: steps.map(needView), ready, trial: null,
    changes: shown ? changesOf(path, row, deeds.marks) : null,
  };
});
