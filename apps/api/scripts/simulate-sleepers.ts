import type { Depth, Role, SleeperId } from '@hollowtide/contracts';
import { FIRST_COMMANDS } from '../src/content/captain.js';
import { perksOf } from '../src/content/perks.js';
import { getSleeper, SLEEPERS } from '../src/content/sleepers.js';
import { WILD_SPECIES, type Species } from '../src/content/species.js';
import { applyAction, createBattle } from '../src/engine/battle.js';
import { buildSleeper } from '../src/engine/enemies.js';
import { pick, type RngHolder } from '../src/engine/rng.js';
import { alive } from '../src/engine/rules.js';
import { unitSetup } from '../src/engine/setup.js';
import { creatureStats } from '../src/engine/stats.js';
import type { BattleState, UnitSetup } from '../src/engine/types.js';
import { insightful } from './insight.js';
import { attackOnly, biggestNumber, sensible, type Policy } from './policies.js';

// npm run sim:sleepers -- [runs] [name] [depth]
const [runs = '300', only, onlyDepth] = process.argv.slice(2);
// What somebody brings who has just got that far
const brings = (level: number): { star: number; rank: number; tiers: [number, number] } => ({
  star: Math.min(4, Math.ceil(level / 15)), rank: level < 15 ? 1 : level < 35 ? 2 : 3, tiers: level < 15 ? [2, 5] : level < 35 ? [3, 6] : [4, 7],
});
const FULL_CREW: Role[] = ['Tanker', 'Combat', 'Support'];

function crew(rng: RngHolder, level: number): UnitSetup[] {
  const { star, rank, tiers: [low, high] } = brings(level);
  const chosen: Species[] = [];
  for (const role of FULL_CREW) chosen.push(pick(rng, WILD_SPECIES.filter((species) => species.role === role && species.tier >= low && species.tier <= high)));
  return chosen.map((species) => unitSetup(species, level, creatureStats(species, level, star, 'even'), rank, { perks: perksOf(star) }));
}
function play(id: SleeperId, depth: Depth, seed: number, policy: Policy): BattleState {
  const rng = { rng: seed * 7919 };
  let { state } = createBattle({ seed, teams: [crew(rng, getSleeper(id).depths[depth].level), buildSleeper({ id, depth })], ai: [null, 'elite'], sleeper: { id, depth }, commands: [FIRST_COMMANDS, null] });
  for (let i = 0; state.winner === null; i++) {
    if (i > 500) throw new Error('Battle never ended');
    state = applyAction(state, 0, policy(state)).state;
  }
  return state;
}

for (const { id } of SLEEPERS.filter((sleeper) => !only || only === 'all' || sleeper.id === only)) for (const depth of [1, 2, 3] as Depth[]) {
  if (onlyDepth && Number(onlyDepth) !== depth) continue;
  const POLICIES: [string, Policy][] = [['attack only', attackOnly], ['biggest number', biggestNumber], ['sensible', sensible], ['knows the rule', insightful(id)]];
  console.log(`\n${getSleeper(id).species}, depth ${depth}`);
  for (const [name, policy] of POLICIES) {
    const ends = Array.from({ length: Number(runs) }, (_, seed) => play(id, depth, seed + 1, policy));
    const share = (rule: (end: BattleState) => boolean) => `${Math.round((100 * ends.filter(rule).length) / ends.length)}%`.padStart(4);
    const mean = (of: (end: BattleState) => number, among = ends) => (among.reduce((sum, end) => sum + of(end), 0) / Math.max(1, among.length)).toFixed(1);
    const won = ends.filter(({ winner }) => winner === 0);
    const toll = new Map<string, number>();
    for (const { sleeper } of ends) for (const [move, amount] of Object.entries(sleeper!.toll)) toll.set(move, (toll.get(move) ?? 0) + amount);
    const all = [...toll.values()].reduce((sum, amount) => sum + amount, 0);
    console.log(name.padEnd(16), 'won', share(({ winner }) => winner === 0), ` rounds ${mean(({ round }) => round)} (won ${mean(({ round }) => round, won)})`, ` phase 2 ${share(({ sleeper }) => sleeper!.phase > 1)}  3 ${share(({ sleeper }) => sleeper!.phase > 2)}`,
      ` standing ${mean((end) => alive(end, 0).length, won)}`, ` answered ${mean(({ sleeper }) => sleeper!.done.answered ?? 0)}`,
      ' ', [...toll].sort(([, a], [, b]) => b - a).map(([move, amount]) => `${move} ${Math.round((100 * amount) / all)}`).join(' '));
  }
}
