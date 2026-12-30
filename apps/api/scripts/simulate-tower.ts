import type { Tier } from '@hollowtide/contracts';
import { FIRST_COMMANDS } from '../src/content/captain.js';
import { ENCOUNTER_WEIGHTS } from '../src/content/capture.js';
import { enemyExp } from '../src/content/economy.js';
import { getSpecies, SPECIES_BY_TIER, speciesNamed, type Species } from '../src/content/species.js';
import { BOONS, CHECKPOINT_EVERY, SKIPPED_FLOOR_ROUNDS, startKit, startPicks, type FloorKind } from '../src/content/tower.js';
import type { ExpeditionMember } from '../src/db/schema.js';
import { applyAction, createBattle } from '../src/engine/battle.js';
import { pick, roll, type RngHolder } from '../src/engine/rng.js';
import { alive } from '../src/engine/rules.js';
import { unitSetup } from '../src/engine/setup.js';
import { creatureStats, gainExp, powerRating } from '../src/engine/stats.js';
import type { BattleState, UnitSetup } from '../src/engine/types.js';
import { blessed, countOf, hindered, rollOffers, takeBoon, totalOf } from '../src/modules/tower/boons.js';
import { floorFoes, floorPlan, GRADES } from '../src/modules/tower/floors.js';
import { afterFloor } from '../src/modules/tower/team.js';
import { rested } from '../src/modules/journey/team.js';
import { attackOnly, sensible, type Policy } from './policies.js';

// npm run sim:tower -- [climb|starts|themes|boons] [runs]
const [scope = 'climb', amount] = process.argv.slice(2);
const DEFAULT_RUNS: Record<string, number> = { climb: 10, starts: 8, themes: 40, boons: 8 };
const RUNS = Number(amount ?? DEFAULT_RUNS[scope]);

interface Fighter { species: Species; level: number; exp: number; star: number; rank: number }
interface Roster { level: number; star: number; rank: number; catches: number }
type Chooser = (offers: string[], run: Run, rng: RngHolder) => string;
interface Run { boons: string[]; team: ExpeditionMember[] }
interface Result { floor: number; rounds: number; kind: FloorKind; lengths: { floor: number; rounds: number; theme: string; won: boolean; left: number }[] }

const TYPICAL: Roster[] = [
  { level: 10, star: 1, rank: 1, catches: 10 }, { level: 20, star: 1, rank: 1, catches: 16 }, { level: 40, star: 2, rank: 2, catches: 26 },
  { level: 60, star: 3, rank: 3, catches: 34 }, { level: 100, star: 4, rank: 4, catches: 44 }, { level: 150, star: 5, rank: 5, catches: 56 },
];
const strong = ({ level, star, rank, catches }: Roster): Roster => ({ level, star: Math.min(5, star + 1), rank: Math.min(5, rank + 1), catches: catches * 2 });

const setupOf = ({ species, level, star, rank }: Fighter): UnitSetup => unitSetup(species, level, creatureStats(species, level, star, 'even'), rank, { creatureId: String(species.id) });
const grownUp = (species: Species, level: number): Species => {
  const needed = species.evolvesFrom === null ? 18 : 34;
  return species.evolvesTo.length && level >= needed ? grownUp(getSpecies(species.evolvesTo[0]!), level) : species;
};
function gather(rng: RngHolder, { level, star, rank, catches }: Roster): Fighter[] {
  const total = Object.values(ENCOUNTER_WEIGHTS).reduce((sum, weight) => sum + weight, 0);
  const caught = new Set<Species>();
  for (let i = 0; i < catches || caught.size < 3; i++) {
    let left = roll(rng) * total;
    const tier = ([1, 2, 3, 4, 5, 6, 7, 8] as Tier[]).find((t) => (left -= ENCOUNTER_WEIGHTS[t]) < 0) ?? 1;
    caught.add(grownUp(pick(rng, SPECIES_BY_TIER.get(tier)!), level));
  }
  const fighters = [...caught].map((species) => ({ species, level, exp: 0, star, rank }));
  const power = (fighter: Fighter) => powerRating(setupOf(fighter).stats);
  fighters.sort((a, b) => power(b) - power(a));
  const crew = (['Tanker', 'Combat', 'Support'] as const).flatMap((role) => fighters.filter(({ species }) => species.role === role).slice(0, 1));
  return crew.length === 3 ? crew : fighters.slice(0, 3);
}

const anyBoon: Chooser = (offers, _run, rng) => pick(rng, offers);
const WORTH: Record<string, number> = {
  practice: 5, pockets: 3.5, whetstone: 5, barnacle: 5, reckless: 4.5, lungs: 4.5, ballast: 4.5, lowwater: 3.5, coat: 3.5, stove: 3.5, keel: 3, hairline: 3, breeze: 3, chair: 1,
};
// Heals when hurt, else spreads its picks
const wiseBoon: Chooser = (offers, { boons, team }) => {
  const down = team.some(({ health }) => health <= 0);
  const low = team.filter(({ health }) => health > 0).reduce((sum, { health }) => sum + health, 0) / team.length;
  const worth = (id: string) => {
    if (id === 'salts') return down ? 9 : 0;
    if (id === 'blanket') return low < 0.55 ? 8 : low < 0.7 ? 4 : 1;
    return (WORTH[id] ?? 2) - countOf(boons, id) * 0.6;
  };
  return offers.reduce((best, id) => (worth(id) > worth(best) ? id : best));
};

function fight(seed: number, season: string, floor: number, fighters: Fighter[], { boons, team }: Run, policy: Policy): BattleState {
  const plan = floorPlan(season, floor);
  const standing = fighters.map((fighter, i) => ({ ...setupOf(fighter), ...team[i]! })).filter(({ health }) => health > 0);
  const mine = blessed(standing, boons, team[0]!.creatureId, standing.length < team.length);
  const foes = hindered(floorFoes(season, plan), boons, plan.kind);
  let { state } = createBattle({ seed, teams: [mine, foes], ai: [null, GRADES[plan.kind]], boss: plan.rule, weather: plan.theme?.weather, commands: [FIRST_COMMANDS, null], ahead: { resolve: totalOf(boons, 'team').resolve } });
  while (state.winner === null) state = applyAction(state, 0, policy(state)).state;
  return state;
}

function climb(seed: number, fighters: Fighter[], startFloor: number, choose: Chooser, season = `week:${seed}`, policy = sensible): Result {
  const rng = { rng: seed * 7919 };
  const lengths: Result['lengths'] = [];
  let run: Run = { boons: startKit(startFloor), team: fighters.map(({ species }) => rested(String(species.id))) };
  let rounds = (startFloor - 1) * SKIPPED_FLOOR_ROUNDS;
  const blessing = () => { run = takeBoon(run, choose(rollOffers(rng, run), run, rng)); };
  for (let i = 0; i < startPicks(startFloor); i++) blessing();
  for (let floor = startFloor; ; floor++) {
    const { kind, level, theme, rule } = floorPlan(season, floor);
    const end = fight(Math.floor(roll(rng) * 2 ** 31), season, floor, fighters, run, policy);
    const left = alive(end, 0).reduce((sum, unit) => sum + unit.hp / unit.maxHp, 0) / fighters.length;
    lengths.push({ floor, rounds: end.round, theme: rule ?? `${theme!.id}${kind === 'elite' ? ' elite' : ''}`, won: end.winner === 0, left });
    if (end.winner !== 0) return { floor: floor - 1, rounds, kind, lengths };
    rounds += end.round;
    for (const fighter of fighters) Object.assign(fighter, gainExp(fighter.level, fighter.exp, fighter.star, enemyExp(level) * 3));
    run = { ...run, team: afterFloor(run.team, end, kind, run.boons) };
    blessing();
  }
}

const sorted = (values: number[]) => [...values].sort((a, b) => a - b);
const quantile = (values: number[], share: number) => sorted(values)[Math.min(values.length - 1, Math.floor(values.length * share))] ?? 0;
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const many = <T>(play: (seed: number) => T) => Array.from({ length: RUNS }, (_, i) => play(i + 1));

function report(label: string, results: Result[]) {
  const floors = results.map(({ floor }) => floor);
  const near = results.flatMap(({ floor, lengths }) => lengths.filter((each) => each.floor > floor - 10).map(({ rounds }) => rounds));
  const all = results.flatMap(({ lengths }) => lengths.map(({ rounds }) => rounds));
  const ends = (kind: FloorKind) => `${Math.round((100 * results.filter((result) => result.kind === kind).length) / results.length)}%`;
  console.log(
    label.padEnd(26), `floor ${quantile(floors, 0.25)} / ${quantile(floors, 0.5)} / ${quantile(floors, 0.75)}`.padEnd(24),
    `rounds ${mean(all).toFixed(1)}, last ten ${mean(near).toFixed(1)}`.padEnd(30), `ends: normal ${ends('normal')} elite ${ends('elite')} boss ${ends('boss')}`,
  );
}

const BEST = ['Mangrave', 'Borealynx', 'Amethowl'];
function climbs() {
  console.log('team'.padEnd(26), 'quarter / median / three quarters');
  for (const roster of TYPICAL) {
    report(`L${roster.level} typical, attack only`, many((seed) => climb(seed, gather({ rng: seed * 104_729 }, roster), 1, anyBoon, undefined, attackOnly)));
  }
  for (const roster of TYPICAL) for (const [kind, own] of [['typical', roster], ['strong', strong(roster)]] as const) for (const [picks, choose] of [['random', anyBoon], ['wise', wiseBoon]] as const) {
    report(`L${roster.level} ${kind}, ${picks}`, many((seed) => climb(seed, gather({ rng: seed * 104_729 }, own), 1, choose)));
  }
  report('L150 best three, wise', many((seed) => climb(seed, BEST.map((name) => ({ species: speciesNamed(name), level: 150, exp: 0, star: 5, rank: 5 })), 1, wiseBoon)));
}

const MIDDLE = TYPICAL.slice(1, 5);
// Only floors close to where a run ended
function themes() {
  const fights = MIDDLE.flatMap((roster) => many((seed) => climb(seed, gather({ rng: seed * 104_729 }, roster), 1, wiseBoon)))
    .flatMap(({ floor, lengths }) => lengths.filter((each) => each.floor > floor - 12));
  for (const [theme, group] of [...Map.groupBy(fights, (each) => each.theme)].sort(([a], [b]) => a.localeCompare(b))) {
    const lost = (100 * group.filter(({ won }) => !won).length) / group.length;
    console.log(theme.padEnd(18), `lost ${lost.toFixed(0)}%`.padEnd(10), `HP left ${(100 * mean(group.map(({ left }) => left))).toFixed(0)}%`.padEnd(14), `rounds ${mean(group.map(({ rounds }) => rounds)).toFixed(1)}`.padEnd(14), group.length);
  }
}
// Always takes one boon when it is offered
function boons() {
  const heights = (favourite: string | null) => MIDDLE.map((roster) => mean(many((seed) => {
    const choose: Chooser = (offers, run, rng) => (favourite && offers.includes(favourite) ? favourite : anyBoon(offers, run, rng));
    return climb(seed, gather({ rng: seed * 104_729 }, roster), 1, choose).floor;
  })));
  const plain = heights(null);
  console.log('random'.padEnd(12), plain.map((floor) => floor.toFixed(1)).join('  '));
  for (const { id } of BOONS) {
    const own = heights(id);
    const change = mean(own.map((floor, i) => (100 * (floor - plain[i]!)) / plain[i]!));
    console.log(id.padEnd(12), own.map((floor) => floor.toFixed(1)).join('  '), `  ${change > 0 ? '+' : ''}${change.toFixed(0)}%`);
  }
}

// Same week, same number of fights, two habits
function week(seed: number, roster: Roster, fights: number, fromCheckpoint: boolean) {
  const fighters = gather({ rng: seed * 104_729 }, roster);
  let reached = climb(seed, structuredClone(fighters), 1, wiseBoon, 'week:before').floor;
  let best = { floor: 0, rounds: 0 };
  let lower = 0;
  for (let used = 0, tries = 0; used < fights; tries++) {
    const start = fromCheckpoint ? Math.max(0, Math.floor(reached / CHECKPOINT_EVERY) - lower) * CHECKPOINT_EVERY + 1 : 1;
    const run = climb(seed * 1000 + tries, fighters, start, wiseBoon, `week:${seed}`);
    used += run.lengths.length;
    if (run.lengths.length > 1 && (run.floor > best.floor || (run.floor === best.floor && run.rounds < best.rounds))) best = run;
    reached = Math.max(reached, run.floor);
    lower = run.lengths.length > CHECKPOINT_EVERY ? 0 : lower + 1;
  }
  return best;
}
function starts() {
  for (const fights of [60, 150]) for (const roster of MIDDLE) {
    const [bottom, top] = [false, true].map((fromCheckpoint) => many((seed) => week(seed, roster, fights, fromCheckpoint)));
    const wins = top!.map((run, i) => run.floor - bottom![i]!.floor);
    const pace = (runs: { floor: number; rounds: number }[]) => mean(runs.map(({ floor, rounds }) => rounds / Math.max(1, floor))).toFixed(1);
    console.log(
      `L${roster.level}, ${fights} fights`.padEnd(20), `from the bottom ${mean(bottom!.map(({ floor }) => floor)).toFixed(1)}, ${pace(bottom!)} rounds a floor`.padEnd(46),
      `from checkpoints ${mean(top!.map(({ floor }) => floor)).toFixed(1)}, ${pace(top!)} rounds a floor`.padEnd(46),
      `checkpoint ahead ${wins.filter((gap) => gap > 0).length}, level ${wins.filter((gap) => gap === 0).length}, behind ${wins.filter((gap) => gap < 0).length}`,
    );
  }
}

const scopes: Record<string, () => void> = { climb: climbs, themes, boons, starts };
const began = Date.now();
(scopes[scope] ?? climbs)();
console.log(`${((Date.now() - began) / 1000).toFixed(0)} s`);
