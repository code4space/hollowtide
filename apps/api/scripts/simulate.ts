import type { ArenaMode, Role, Tier } from '@hollowtide/contracts';
import { DUEL_ROUNDS, duelSetup } from '../src/content/duels.js';
import { ENCOUNTER_WEIGHTS } from '../src/content/capture.js';
import { FIRST_COMMANDS, RIVAL_COMMANDS } from '../src/content/captain.js';
import { ISLANDS, type Island, type IslandNode } from '../src/content/islands.js';
import { SPECIES, SPECIES_BY_TIER, WILD_SPECIES, type Species } from '../src/content/species.js';
import { applyAction, createBattle } from '../src/engine/battle.js';
import { buildEnemies, buildFight, DIFFICULTY } from '../src/engine/enemies.js';
import { pick, roll, type RngHolder } from '../src/engine/rng.js';
import { activeUnit } from '../src/engine/rules.js';
import { unitSetup } from '../src/engine/setup.js';
import { creatureStats, powerRating } from '../src/engine/stats.js';
import type { BattleState, UnitSetup } from '../src/engine/types.js';
import { QUIRK_IDS } from '../src/content/quirks.js';
import { withQuirks } from '../src/engine/quirks/assign.js';
import type { QuirkId } from '@hollowtide/contracts';
import { attackOnly, biggestNumber, blindToQuirks, sensible, type Policy } from './policies.js';

// npm run sim -- [arena|growth|teams|species|islands|newcomers|duels|quirks] [runs] [island or mode] [place or level]
// npm run sim -- [lines|forms|abilities|leanings|synergy|company|weather] [runs] lives in simulate-kits.ts
// npm run sim -- strategies [fights each] [early|middle|late|all] [crews of each] lives in simulate-strategies.ts
const [scope = 'arena', runs = '600', only, place] = process.argv.slice(2);
const RUNS = Number(runs);

const POLICIES = [['attack only', attackOnly], ['biggest number', biggestNumber], ['sensible', sensible]] as const;

const member = (s: Species, level: number, star = 1, rank = 1): UnitSetup => unitSetup(s, level, creatureStats(s, level, star, 'even'), rank, { creatureId: String(s.id) });

function finish(start: BattleState, policy: Policy) {
  let state = start;
  for (let i = 0; state.winner === null; i++) {
    if (i > 500) throw new Error('Battle never ended');
    state = applyAction(state, 0, policy(state)).state;
  }
  return state;
}

class Tally {
  wins = 0; rounds = 0; count = 0;
  add(end: BattleState) { this.count += 1; this.rounds += end.round; if (end.winner === 0) this.wins += 1; }
  get rate() { return (100 * this.wins) / Math.max(1, this.count); }
  toString() { return `${this.rate.toFixed(0)}% ${(this.rounds / Math.max(1, this.count)).toFixed(1)}r`; }
}
const repeat = (play: (seed: number) => BattleState, runCount = RUNS) => {
  const tally = new Tally();
  for (let seed = 1; seed <= runCount; seed++) tally.add(play(seed));
  return tally;
};

function trio(rng: RngHolder, pool: Species[]): Species[] {
  const chosen = new Set<Species>();
  while (chosen.size < 3) chosen.add(pick(rng, pool));
  return [...chosen];
}

const FULL_CREW: Role[] = ['Tanker', 'Combat', 'Support'];
const strongest = (role: Role, howMany: number) => SPECIES.filter((s) => s.role === role)
  .sort((a, b) => powerRating(creatureStats(b, 30, 1, 'even')) - powerRating(creatureStats(a, 30, 1, 'even'))).slice(0, howMany);
// Teams as real players grow them
function growth() {
  for (const mode of ['normal', 'highStakes'] as ArenaMode[]) for (const [level, star, rank] of [[8, 1, 1], [20, 2, 2], [35, 3, 3], [60, 5, 5]] as const) {
    if ((only && only !== mode) || (place && Number(place) !== level)) continue;
    const cells = POLICIES.flatMap(([name, policy]) => [30, 3].map((howMany) => `${name}${howMany === 3 ? ', best' : ''} ${repeat((seed) => {
      const rng = { rng: seed * 7919 };
      const team = FULL_CREW.map((role) => ({ ...member(pick(rng, strongest(role, howMany)), level, star, rank), star }));
      return finish(createBattle({ seed, teams: [team, buildEnemies(rng, mode, team)], ai: [null, DIFFICULTY[mode].grade], commands: [FIRST_COMMANDS, mode === 'highStakes' ? RIVAL_COMMANDS : null] }).state, policy);
    })}`));
    console.log(mode.padEnd(11), `L${level} star ${star} rank ${rank}`.padEnd(20), cells.join('   '));
  }
}

function arena() {
  for (const mode of ['normal', 'highStakes'] as ArenaMode[]) for (const [name, policy] of POLICIES) {
    const cells = [3, 15, 30, 60].map((level) => `L${level} ${repeat((seed) => {
      const rng = { rng: seed * 7919 };
      const team = trio(rng, SPECIES).map((s) => member(s, level));
      return finish(createBattle({ seed, teams: [team, buildEnemies(rng, mode, team)], ai: [null, DIFFICULTY[mode].grade], commands: [FIRST_COMMANDS, mode === 'highStakes' ? RIVAL_COMMANDS : null] }).state, policy);
    })}`);
    console.log(mode.padEnd(11), name.padEnd(12), cells.join('   '));
  }
}

const SHORT: Record<Role, string> = { Tanker: 'T', Combat: 'C', Support: 'S' };
const ROLES: Role[] = ['Tanker', 'Combat', 'Support'];
// Same tier on both sides, so only the mix differs
function teams() {
  for (const a of ROLES) for (const b of ROLES) for (const c of ROLES) {
    if (ROLES.indexOf(a) > ROLES.indexOf(b) || ROLES.indexOf(b) > ROLES.indexOf(c)) continue;
    const tally = repeat((seed) => {
      const rng = { rng: seed * 7919 };
      const tier = pick(rng, [3, 4, 5, 6]);
      const near = SPECIES.filter((s) => Math.abs(s.tier - tier) <= 1);
      const chosen: Species[] = [];
      for (const role of [a, b, c]) chosen.push(pick(rng, near.filter((s) => s.role === role && !chosen.includes(s))));
      const team = chosen.map((s) => member(s, 30));
      return finish(createBattle({ seed, teams: [team, buildEnemies(rng, 'highStakes', team)], ai: [null, 'elite'], commands: [FIRST_COMMANDS, RIVAL_COMMANDS] }).state, sensible);
    });
    console.log([a, b, c].map((role) => SHORT[role]).join(''), String(tally));
  }
}

function species() {
  const rows = SPECIES.map((s) => {
    const near = SPECIES.filter((other) => Math.abs(other.tier - s.tier) <= 1 && other !== s);
    const tally = repeat((seed) => {
      const rng = { rng: seed * 7919 + s.id };
      const team = [s, ...trio(rng, near).slice(0, 2)].map((entry) => member(entry, 30));
      const foes = trio(rng, near).map((entry) => member(entry, 30));
      return finish(createBattle({ seed, teams: [team, foes], ai: [null, 'elite'], commands: [FIRST_COMMANDS, RIVAL_COMMANDS] }).state, sensible);
    });
    return { s, tally };
  }).sort((a, b) => b.tally.rate - a.tally.rate);
  for (const { s, tally } of rows) console.log(s.name.padEnd(12), `T${s.tier}`, SHORT[s.role], s.elements.join('/').padEnd(12), s.kit.padEnd(12), String(tally));
}

// What bots have by then, a little lower
interface Grown { catches: number; star: number; rank: number }
const GROWN: Record<string, Grown> = {
  drybell: { catches: 8, star: 1, rank: 1 }, lanternmire: { catches: 20, star: 2, rank: 2 }, kiln: { catches: 26, star: 3, rank: 2 },
  vane: { catches: 32, star: 3, rank: 3 }, stillwater: { catches: 38, star: 4, rank: 4 },
};
// Best three of the catches
function likelyTeam(rng: RngHolder, level: number, { catches, star, rank }: Grown): UnitSetup[] {
  const total = Object.values(ENCOUNTER_WEIGHTS).reduce((sum, weight) => sum + weight, 0);
  const caught = new Set<Species>();
  while (caught.size < catches) {
    let left = roll(rng) * total;
    const tier = ([1, 2, 3, 4, 5, 6, 7, 8] as Tier[]).find((t) => (left -= ENCOUNTER_WEIGHTS[t]) < 0) ?? 1;
    caught.add(pick(rng, SPECIES_BY_TIER.get(tier)!));
  }
  return [...caught].map((s) => member(s, level, star, rank)).sort((a, b) => powerRating(b.stats) - powerRating(a.stats)).slice(0, 3);
}

function fightNode(seed: number, { id }: Island, { fight }: IslandNode, offset: number, policy: Policy) {
  const team = likelyTeam({ rng: seed * 7919 }, Math.max(1, fight!.level + offset), GROWN[id]!);
  return finish(createBattle({ seed, teams: [team, buildFight({ rng: seed * 104_729 }, fight!, team)], ai: [null, fight!.grade], boss: fight!.boss?.rule, weather: fight!.weather, commands: [FIRST_COMMANDS, null] }).state, policy);
}
function islands() {
  for (const island of ISLANDS.filter(({ id }) => !only || id === only)) {
    console.log(`\n${island.name}`);
    for (const node of island.nodes.filter(({ id, fight }) => fight && (!place || id === place))) {
      const cells = POLICIES.flatMap(([, policy]) => [-1, 1].map((offset) => String(repeat((seed) => fightNode(seed, island, node, offset, policy)))));
      console.log(`  ${node.id.padEnd(12)} L${String(node.fight!.level).padEnd(3)} attack -1/+1: ${cells[0]!.padEnd(10)} ${cells[1]!.padEnd(10)} biggest number: ${cells[2]!.padEnd(10)} ${cells[3]!.padEnd(10)} sensible: ${cells[4]!.padEnd(10)} ${cells[5]}`);
    }
  }
}

// A starter alone, then with first catches
function newcomers() {
  const starters = WILD_SPECIES.filter((s) => s.tier === 2 && s.evolvesFrom === null && s.evolvesTo.length > 0);
  const early = WILD_SPECIES.filter((s) => s.tier <= 4);
  const firstFights = ISLANDS[0]!.nodes.filter(({ fight }) => fight).slice(0, 2);
  for (const { id, fight } of firstFights) for (const friends of [0, 1, 2]) {
    const cells = ROLES.flatMap((role) => POLICIES.map(([name, policy]) => `${SHORT[role]} ${name} ${repeat((seed) => {
      const rng = { rng: seed * 7919 };
      const starter = pick(rng, starters.filter((s) => s.role === role));
      const caught = trio(rng, early.filter((s) => s !== starter)).slice(0, friends);
      const team = [starter, ...caught].map((s) => member(s, 1));
      return finish(createBattle({ seed, teams: [team, buildFight({ rng: seed * 104_729 }, fight!, team)], ai: [null, fight!.grade], weather: fight!.weather }).state, policy);
    })}`));
    console.log(id.padEnd(10), `friends ${friends}`, cells.join('   '));
  }
}

// Plans stay hidden, as between people
function duel(seed: number, teams: [UnitSetup[], UnitSetup[]]) {
  let { state } = createBattle({ seed, teams, ai: [null, null], roundLimit: DUEL_ROUNDS, commands: [FIRST_COMMANDS, FIRST_COMMANDS] });
  while (state.winner === null) state = applyAction(state, activeUnit(state)!.side, sensible(state)).state;
  return state;
}

// Two equal minds, so only teams and seats differ
function duels() {
  const crew = (rng: RngHolder, fits: (tier: Tier) => boolean) => ROLES.map((role) => duelSetup(pick(rng, SPECIES.filter((s) => s.role === role && fits(s.tier)))));
  const any = () => true;
  const pairs: [string, (rng: RngHolder) => [UnitSetup[], UnitSetup[]]][] = [
    ['same team', (rng) => { const team = crew(rng, any); return [team, team]; }],
    ['any teams', (rng) => [crew(rng, any), crew(rng, any)]],
    ['tier 6+ against 1 to 3', (rng) => [crew(rng, (tier) => tier >= 6), crew(rng, (tier) => tier <= 3)]],
  ];
  for (const [name, teamsFor] of pairs) {
    let capped = 0;
    const tally = repeat((seed) => {
      const [first, second] = teamsFor({ rng: seed * 7919 });
      // A mirror measures the seat, so it keeps it
      const swap = first !== second && seed % 2 === 0;
      const state = duel(seed, swap ? [second, first] : [first, second]);
      if ([0, 1].every((side) => state.units.some((unit) => unit.side === side && unit.hp > 0))) capped += 1;
      return swap ? { ...state, winner: state.winner === 0 ? 1 : 0 } : state;
    });
    console.log(name.padEnd(24), `first wins ${tally}`, `decided by the round limit ${((100 * capped) / RUNS).toFixed(0)}%`);
  }
}

// What a habit costs, and whether knowing it changes the fight
function quirks() {
  const level = Number(place) || 30;
  const play = (seed: number, id: QuirkId | null, policy: Policy) => {
    const rng = { rng: seed * 7919 };
    const team = FULL_CREW.map((role) => ({ ...member(pick(rng, strongest(role, 30)), level, 2, 2), star: 2 }));
    const mode = only === 'highStakes' ? only : 'normal';
    const plain = buildEnemies(rng, mode, team).map(({ quirk: _, ...foe }): UnitSetup => foe);
    const foes = id ? withQuirks(rng, plain, [id]) : plain;
    const holder = foes.findIndex(({ quirk }) => quirk);
    let { state } = createBattle({ seed, teams: [team, foes], ai: [null, DIFFICULTY[mode].grade], commands: [FIRST_COMMANDS, mode === 'highStakes' ? RIVAL_COMMANDS : null] });
    const fallen: string[] = [];
    let [moves, changed] = [0, 0];
    while (state.winner === null) {
      const action = policy(structuredClone(state));
      const other = blindToQuirks(structuredClone(state));
      if (action.type !== 'command') { moves += 1; if (JSON.stringify(action) !== JSON.stringify(other)) changed += 1; }
      const step = applyAction(state, 0, action);
      state = step.state;
      for (const event of step.events) if (event.t === 'faint' && event.unit.startsWith('b')) fallen.push(event.unit);
    }
    return { state, moves, changed, first: holder >= 0 && fallen[0] === `b${holder}`, fell: fallen.length > 0 };
  };
  for (const id of [null, ...QUIRK_IDS]) for (const [name, policy] of [['knows it', sensible], ['blind to it', blindToQuirks], ['biggest number', biggestNumber]] as const) {
    const tally = new Tally();
    let [moves, changed, first, fell] = [0, 0, 0, 0];
    for (let seed = 1; seed <= RUNS; seed++) {
      const end = play(seed, id, policy);
      tally.add(end.state);
      moves += end.moves; changed += end.changed; first += Number(end.first); fell += Number(end.fell);
    }
    console.log(String(id ?? 'nobody').padEnd(12), name.padEnd(15), String(tally).padEnd(12), `falls first ${((100 * first) / Math.max(1, fell)).toFixed(0)}%`.padEnd(18), name === 'knows it' ? `other choice ${((100 * changed) / moves).toFixed(0)}%` : '');
  }
}

const scopes: Record<string, () => void> = { arena, growth, teams, species, islands, newcomers, duels, quirks };
if (['lines', 'forms', 'abilities', 'leanings', 'synergy', 'company', 'weather'].includes(scope)) await import('./simulate-kits.js');
else if (scope === 'strategies') await import('./simulate-strategies.js');
else (scopes[scope] ?? arena)();
