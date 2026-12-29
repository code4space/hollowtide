import type { Role } from '@hollowtide/contracts';
import { FIRST_COMMANDS } from '../src/content/captain.js';
import { pathInto } from '../src/content/evolutions.js';
import { unfolded } from '../src/content/effects.js';
import { skillsFor } from '../src/content/skills.js';
import { SPECIES, type Species } from '../src/content/species.js';
import { TRIALS, type TrialDef } from '../src/content/trials.js';
import { applyAction, createBattle } from '../src/engine/battle.js';
import { buildReflection } from '../src/engine/enemies.js';
import { pick, type RngHolder } from '../src/engine/rng.js';
import { unitSetup } from '../src/engine/setup.js';
import { creatureStats } from '../src/engine/stats.js';
import type { BattleState, UnitSetup } from '../src/engine/types.js';
import { vowKept } from '../src/engine/vow.js';
import { sensible, type Policy } from './policies.js';
import { mindful } from './vows.js';

// npm run sim:trials -- [runs] [names of the forms, with commas, or all] [tune, or another might]
// The vow should hold in 45 to 65 of 100 tries by somebody who minds it
const [runs = '200', names = 'all', wish] = process.argv.slice(2);
const only = names === 'all' ? null : names.toLowerCase().split(',');
// What somebody brings who has just got that far
const BRINGS = { star: 3, rank: 3, tiers: [4, 7] as const };
const FULL_CREW: Role[] = ['Tanker', 'Combat', 'Support'];

const marks = (species: Species) => skillsFor(species).some(({ effects }) => unfolded(effects).some((effect) => effect.kind === 'condition' && effect.id === 'marked'));
const fits = ({ tier, source }: Species) => source === 'wild' && tier >= BRINGS.tiers[0] && tier <= BRINGS.tiers[1];
const member = (species: Species, level: number): UnitSetup =>
  unitSetup(species, level, creatureStats(species, level, BRINGS.star, 'even'), BRINGS.rank, { creatureId: String(species.id) });

// One of each role, and somebody who marks when the vow needs it
function crew(rng: RngHolder, { into, vow, level }: TrialDef): UnitSetup[] {
  const candidate = pathInto(into.id)!.from;
  const friends = FULL_CREW.filter((role) => role !== candidate.role).map((role, i) => {
    const able = SPECIES.filter((species) => species.role === role && fits(species));
    const markers = able.filter(marks);
    return pick(rng, vow === 'eyesOnIt' && i === 0 && markers.length ? markers : able);
  });
  return [candidate, ...friends].map((species) => member(species, level));
}
function play(trial: TrialDef, seed: number, policy: Policy): BattleState {
  const rng = { rng: seed * 7919 + trial.into.id };
  const team = crew(rng, trial);
  let { state } = createBattle({ seed, teams: [team, buildReflection(trial)], ai: [null, 'elite'], commands: [FIRST_COMMANDS, null], vow: { id: trial.vow, creatureId: team[0]!.creatureId! } });
  for (let i = 0; state.winner === null; i++) {
    if (i > 500) throw new Error('Battle never ended');
    state = applyAction(state, 0, policy(state)).state;
  }
  return state;
}

const GOAL = 0.55;
const endsOf = (trial: TrialDef, policy: Policy) => Array.from({ length: Number(runs) }, (_, seed) => play(trial, seed + 1, policy));
const shareOf = (ends: BattleState[], rule: (end: BattleState) => boolean) => ends.filter(rule).length / ends.length;
// The strength that makes the vow hold as often as it should
function tuned(def: TrialDef): TrialDef {
  let [low, high] = [0.4, 2.8];
  for (let step = 0; step < 7; step++) {
    const might = (low + high) / 2;
    if (shareOf(endsOf({ ...def, might }, mindful), vowKept) > GOAL) low = might; else high = might;
  }
  return { ...def, might: Number(((low + high) / 2).toFixed(2)) };
}
const percent = (share: number) => `${Math.round(share * 100)}%`.padStart(4);

for (const def of TRIALS.filter(({ into }) => !only || only.includes(into.name.toLowerCase()))) {
  const trial = wish === 'tune' ? tuned(def) : wish ? { ...def, might: Number(wish) } : def;
  const cells = ([['heedless', sensible], ['mindful', mindful]] as const).map(([name, policy]) => {
    const ends = endsOf(trial, policy);
    const rounds = ends.reduce((sum, { round }) => sum + round, 0) / ends.length;
    return `${name}: won ${percent(shareOf(ends, ({ winner }) => winner === 0))}, vow ${percent(shareOf(ends, vowKept))}, ${rounds.toFixed(1)} rounds`;
  });
  console.log(trial.into.name.padEnd(12), trial.vow.padEnd(15), `might ${trial.might} bulk ${trial.bulk}`.padEnd(20), cells.join('   '));
}
