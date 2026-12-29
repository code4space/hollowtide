import type { StrategyId } from '@hollowtide/contracts';
import { STRATEGIES } from '../src/content/strategies.js';
import { battleSetup } from '../src/modules/roster/creature.js';
import { chooseAll, gather } from '../src/modules/roster/lineups/choose.js';
import { scouted } from '../src/modules/roster/scout.js';
import { sensible } from './policies.js';
import { crewOf, STAGES } from './strategies/crews.js';
import { fairEase, fight, GROUNDS } from './strategies/grounds.js';

// npm run sim -- strategies [fights each] [early|middle|late|all] [crews of each] [first crew]
const [, runs = '20', only = 'all', crews = '2', first = '1'] = process.argv.slice(2);
const RUNS = Number(runs);
const SEEDS = Array.from({ length: Number(crews) }, (_, i) => i + Number(first));

interface Row { won: number; left: number; rounds: number }
const table = new Map<string, Map<StrategyId, Row[]>>();
const cell = (value: string) => value.padStart(9);
const mean = (rows: Row[], of: (row: Row) => number) => rows.reduce((sum, row) => sum + of(row), 0) / Math.max(1, rows.length);
// Whoever wins most, and keeps most where that is even
const rate = (rows: Row[]) => mean(rows, ({ won }) => won) + mean(rows, ({ left }) => left) / 4;

for (const stage of STAGES.filter(({ name }) => only === 'all' || name === only)) for (const seed of SEEDS) {
  const crew = gather(crewOf(stage, seed).map((row) => scouted(row)), []);
  const [lineups, { level }] = [chooseAll(crew), crew.scale];
  console.log(`\n${stage.name} ${seed}`);
  for (const { strategy, jobs } of lineups) console.log(`  ${strategy.name.padEnd(14)} ${jobs.map(({ member }) => `${member.reading.setup.name} ${member.reading.setup.level}`).join(', ')}`);
  const teams = lineups.map(({ jobs }) => jobs.map(({ member }) => battleSetup(member.row)));
  for (const ground of GROUNDS) {
    const ease = fairEase(ground, teams, { level, policy: sensible });
    const rows = table.get(ground.name) ?? new Map<StrategyId, Row[]>();
    table.set(ground.name, rows);
    lineups.forEach(({ strategy: { id } }, i) => {
      const bouts = Array.from({ length: RUNS }, (_, run) => fight(ground, teams[i]!, run + 1, { level, ease, policy: sensible }));
      const row = { won: bouts.filter(({ won }) => won).length / RUNS, left: bouts.reduce((sum, { left }) => sum + left, 0) / RUNS, rounds: bouts.reduce((sum, { rounds }) => sum + rounds, 0) / RUNS };
      rows.set(id, [...(rows.get(id) ?? []), row]);
    });
  }
}

const best = new Map<StrategyId, string[]>();
console.log(`\n${''.padEnd(28)}${STRATEGIES.map(({ name }) => cell(name.slice(0, 8))).join('')}   best`);
for (const [name, rows] of table) {
  const top = STRATEGIES.reduce((first, each) => (rate(rows.get(each.id)!) > rate(rows.get(first.id)!) ? each : first));
  best.set(top.id, [...(best.get(top.id) ?? []), name]);
  console.log(`${name.padEnd(28)}${STRATEGIES.map(({ id }) => cell(`${Math.round(100 * mean(rows.get(id)!, ({ won }) => won))}%${id === top.id ? '*' : ' '}`)).join('')}   ${top.name}`);
}
const all = (id: StrategyId) => [...table.values()].flatMap((rows) => rows.get(id)!);
console.log(`${'all of them'.padEnd(28)}${STRATEGIES.map(({ id }) => cell(`${Math.round(100 * mean(all(id), ({ won }) => won))}% `)).join('')}`);
console.log(`${'rounds'.padEnd(28)}${STRATEGIES.map(({ id }) => cell(`${mean(all(id), ({ rounds }) => rounds).toFixed(1)} `)).join('')}`);
console.log(`\nBest somewhere: ${best.size} of ${STRATEGIES.length}`);
for (const { id, name } of STRATEGIES) console.log(`  ${name.padEnd(14)} ${best.get(id)?.join(', ') ?? 'nowhere'}`);
