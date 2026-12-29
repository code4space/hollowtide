import { sql } from 'drizzle-orm';
import { attackOnly, sensible } from '../policies.js';
import { average, Bot, CHARMS, type Checkpoint, type Fight } from './bot.js';
import { openWorld } from './world.js';

// npm run bots -- [players] [fights each] [sensible|attack]
const [players = '6', fights = '120', style = 'sensible'] = process.argv.slice(2);
const world = await openWorld();
const started = performance.now();
// Every other one never scatters bait
const bots = Array.from({ length: Number(players) }, (_, i) => new Bot(world, i, style === 'attack' ? attackOnly : sensible, Number(fights), i % 2 === 0));
const pulse = setInterval(() => process.stderr.write(`${bots.map((bot) => bot.fights.length).join(' ')}\n`), 5000);
const results = await Promise.allSettled(bots.map((bot) => bot.live()));

const line = (label: string, list: Fight[]) => list.length && console.log(
  label.padEnd(34), `${list.length} fights`.padEnd(12), `${Math.round(100 * average(list.map(({ won }) => Number(won))))}% won`.padEnd(10),
  `${average(list.map(({ rounds }) => rounds)).toFixed(1)} rounds`.padEnd(13), `team L${average(list.map(({ team }) => team)).toFixed(0)} against L${average(list.map(({ foes }) => foes)).toFixed(0)}`.padEnd(24),
  `star ${average(list.map(({ star }) => star)).toFixed(1)} rank ${average(list.map(({ rank }) => rank)).toFixed(1)}`,
);
const all = bots.flatMap((bot) => bot.fights);
console.log(`\n${bots.length} players, ${all.length} fights, ${((performance.now() - started) / 1000).toFixed(0)} s, style ${style}`);
line('everything', all);
for (const place of new Set(all.map((fight) => fight.place.split('/')[0]!))) {
  const here = all.filter((fight) => fight.place.split('/')[0] === place);
  line(place, here);
  if (place !== 'arena' && place !== 'tower') for (const node of new Set(here.map((fight) => fight.place))) line(`   ${node.split('/')[1]}`, here.filter((fight) => fight.place === node));
}
for (const bot of bots) {
  console.log(`\n${bot.name}`, JSON.stringify(bot.rolls), 'searched', JSON.stringify(bot.searched));
  for (const { at, text, level } of bot.milestones) console.log(`  after ${String(at).padStart(3)} fights`, text, level ? `(level ${level.toFixed(0)})` : '');
}

console.log('\nprogress: fights, team level, kinds befriended, draws used, dust, shards, bait in hand (average)');
for (const [step, points] of [...Map.groupBy(bots.flatMap((bot) => bot.checkpoints), ({ at }) => Math.floor(at / 10) * 10)].sort(([a], [b]) => a - b)) {
  const of = (key: keyof Checkpoint) => average(points.map((point) => point[key])).toFixed(0).padStart(5);
  console.log(String(step).padStart(5), of('level'), of('kinds'), of('draws'), of('dust'), of('shard'), of('bait'));
}

for (const [scatters, some] of Map.groupBy(bots, (bot) => bot.scatters)) {
  console.log(scatters ? '\nscatters spare bait' : '\nnever scatters', CHARMS.map((charm) => `${charm} ${average(some.map((bot) => bot.held[charm] ?? 0)).toFixed(0)}`).join('  '),
    `after ${average(some.map((bot) => bot.rolls.draws)).toFixed(0)} searches and ${average(some.map((bot) => bot.rolls.baited)).toFixed(0)} scattered`);
}

const { rows: income } = await world.db.execute<{ source: string; resource: string; total: string }>(sql`
  select source, resource, sum(delta) as total from ledger where delta > 0 group by source, resource`);
console.log(`\nincome per ten fights`);
for (const [source, rows] of Map.groupBy(income, (row) => row.source)) {
  console.log(source.padEnd(12), rows.map(({ resource, total }) => `${resource} ${((10 * Number(total)) / all.length).toFixed(1)}`).join('  '));
}

const { rows: unbalanced } = await world.db.execute(sql`
  select b.player_id, b.resource, b.amount, coalesce(sum(l.delta), 0) as ledger from balances b
  left join ledger l on l.player_id = b.player_id and l.resource = b.resource
  group by b.player_id, b.resource, b.amount having b.amount <> coalesce(sum(l.delta), 0)`);
const problems = [...new Set(bots.flatMap((bot) => [...bot.problems])), ...results.flatMap((result) => (result.status === 'rejected' ? [String(result.reason)] : [])),
  ...unbalanced.map((row) => `balance differs from the ledger: ${JSON.stringify(row)}`)];
console.log(problems.length ? `\n${problems.length} PROBLEMS\n${problems.join('\n')}` : '\nNo problems found');
clearInterval(pulse);
await world.close();
process.exit(problems.length ? 1 : 0);
