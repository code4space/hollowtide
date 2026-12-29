import type { ArenaMode, Depth, Stance } from '@hollowtide/contracts';
import { FIRST_COMMANDS, RIVAL_COMMANDS } from '../src/content/captain.js';
import { ISLANDS } from '../src/content/islands.js';
import { STANCES } from '../src/content/mate.js';
import { SLEEPERS } from '../src/content/sleepers.js';
import { applyAction, createBattle } from '../src/engine/battle.js';
import { buildEnemies, buildFight, buildSleeper, DIFFICULTY } from '../src/engine/enemies.js';
import { pilot } from '../src/engine/pilot.js';
import { activeUnit, alive } from '../src/engine/rules.js';
import type { BattleState, Grade } from '../src/engine/types.js';
import { divers, grownCrew, GROWN, GROWTH, likelyTeam } from './crews.js';
import { insightful } from './insight.js';
import { sensible, type Policy } from './policies.js';

// npm run sim:mate -- [normal|highStakes|wild|trainer|elite|boss|sleepers|all] [runs] [stances or policies, with commas] [part of a name]
const [only = 'all', runs = '100', who, where = ''] = process.argv.slice(2);

type Start = (seed: number) => BattleState;
interface Field { name: string; starts: Start[]; careful?: Policy }
const arena = (mode: ArenaMode): Field => ({
  name: mode, starts: GROWTH.map((grown) => (seed) => {
    const team = grownCrew({ rng: seed * 7919 }, 30, grown);
    const { grade } = DIFFICULTY[mode];
    return createBattle({ seed, teams: [team, buildEnemies({ rng: seed * 104_729 }, mode, team)], ai: [null, grade], commands: [FIRST_COMMANDS, mode === 'highStakes' ? RIVAL_COMMANDS : null] }).state;
  }),
});
const onIslands = (grade: Grade, only?: string): Field => ({
  name: only ? `${grade} ${only}` : grade, starts: ISLANDS.filter(({ id }) => !only || id === only).flatMap(({ id, nodes }) => nodes.flatMap(({ fight }) => (fight?.grade !== grade ? [] : [(seed: number) => {
    const team = likelyTeam({ rng: seed * 7919 }, fight.level, GROWN[id]!);
    return createBattle({ seed, teams: [team, buildFight({ rng: seed * 104_729 }, fight, team)], ai: [null, grade], boss: fight.boss?.rule, weather: fight.weather, commands: [FIRST_COMMANDS, null] }).state;
  }]))),
});
const inTheDeep = (depth: Depth): Field[] => SLEEPERS.map(({ id, depths, species }) => ({
  name: `${species} ${depth}`, careful: insightful(id),
  starts: [(seed) => createBattle({ seed, teams: [divers({ rng: seed * 7919 }, depths[depth].level), buildSleeper({ id, depth })], ai: [null, 'elite'], sleeper: { id, depth }, commands: [FIRST_COMMANDS, null] }).state],
}));
const FIELDS: Record<string, () => Field[]> = {
  normal: () => [arena('normal')], highStakes: () => [arena('highStakes')], wild: () => [onIslands('wild')], trainer: () => [onIslands('trainer')], elite: () => [onIslands('elite')], boss: () => ISLANDS.map(({ id }) => onIslands('boss', id)),
  sleepers: () => ([1, 3] as Depth[]).flatMap(inTheDeep),
};

class Log {
  wins = 0; rounds = 0; count = 0; left = 0; spent = 0; decisions = 0;
  play(start: BattleState, policy: Policy) {
    let state = start;
    while (state.winner === null) {
      const from = performance.now();
      const action = policy(state);
      this.spent += performance.now() - from;
      this.decisions += 1;
      state = applyAction(state, 0, action).state;
    }
    this.count += 1;
    if (state.winner !== 0) return;
    this.wins += 1;
    this.rounds += state.round;
    const team = state.units.filter(({ side }) => side === 0);
    this.left += alive(state, 0).reduce((sum, { hp }) => sum + hp, 0) / team.reduce((sum, { maxHp }) => sum + maxHp, 0);
  }
  toString() {
    const won = Math.max(1, this.wins);
    return `${`${((100 * this.wins) / this.count).toFixed(0)}%`.padStart(4)} ${(this.rounds / won).toFixed(1).padStart(4)}r ${((100 * this.left) / won).toFixed(0).padStart(2)}hp ${(this.spent / this.decisions).toFixed(1)}ms`;
  }
}
const ledBy = (stance: Stance): Policy => (state) => pilot(state, activeUnit(state)!, stance);

for (const [group, fields] of Object.entries(FIELDS)) {
  if (only !== 'all' && only !== group) continue;
  for (const { name, starts, careful } of fields().filter((field) => field.name.includes(where))) {
    const policies: [string, Policy][] = [['sensible', sensible], ...(careful ? [['careful', careful] as [string, Policy]] : []), ...STANCES.map(({ id }): [string, Policy] => [id, ledBy(id)])];
    const cells = policies.filter(([id]) => !who || who === 'all' || who.split(',').includes(id)).map(([id, policy]) => {
      const log = new Log();
      for (const start of starts) for (let seed = 1; seed <= Math.ceil(Number(runs) / starts.length); seed++) log.play(start(seed), policy);
      return `${id} ${log}`;
    });
    console.log(name.padEnd(18), cells.join('  | '));
  }
}
