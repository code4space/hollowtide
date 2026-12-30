import type { Role, SkillSlot, WeatherId } from '@hollowtide/contracts';
import { DUEL_ROUNDS, duelSetup } from '../src/content/duels.js';
import type { KitId } from '../src/content/roster.js';
import { skillsFor } from '../src/content/skills.js';
import { SPECIES, type Species } from '../src/content/species.js';
import { WEATHERS } from '../src/content/weather.js';
import { FIRST_COMMANDS } from '../src/content/captain.js';
import { chooseCommand, chooseIntent, optionsFor, type Option } from '../src/engine/ai.js';
import { applyAction, createBattle } from '../src/engine/battle.js';
import { pick, type RngHolder } from '../src/engine/rng.js';
import { activeUnit, alive, conditionOf, unitOf } from '../src/engine/rules.js';
import type { BattleState, Side, UnitSetup } from '../src/engine/types.js';
import { ARCHETYPES, type Archetype } from './archetypes.js';
import { sharded } from './shards.js';

// npm run sim -- [lines|forms|abilities|leanings|synergy|company|weather] [battles for each row] [names of kinds, or of ideas, with commas]
const [scope = 'lines', amount, ...rest] = process.argv.slice(2);
const DEFAULTS: Record<string, number> = { lines: 400, forms: 600, abilities: 600, leanings: 600, synergy: 1200, company: 600, weather: 600 };
const RUNS = Number(amount ?? DEFAULTS[scope]);
const part = rest.find((text) => text.includes('/'));
const NAMED = rest.find((text) => text !== part)?.toLowerCase().split(',');
const named = (species: Species[]) => species.filter(({ name, kit }) => !NAMED || NAMED.includes(name.toLowerCase()) || NAMED.includes(kit));

const ROLES: Role[] = ['Tanker', 'Combat', 'Support'];
const SLOTS: SkillSlot[] = ['knack', 'element', 'signature'];
const TRAIT = SLOTS.length;
export const LINES: Species[] = [...Map.groupBy(SPECIES, ({ kit }) => kit).values()].map((forms) => forms.at(-1)!);
const lineOf = (kit: KitId) => LINES.find((species) => species.kit === kit)!;

interface Watch { id: string; ready: number[]; used: number[]; turns: number }
let reactions: [number, number] = [0, 0];
interface Fight { seed: number; teams: [UnitSetup[], UnitSetup[]]; watch?: Watch; banned?: { id: string; slot: number }; lean?: { id: string; slot: number; by: number }; weather?: WeatherId }
// Two equal minds that look again before every turn
function play({ seed, teams, watch, banned, lean, weather }: Fight): BattleState {
  let { state } = createBattle({ seed, teams, ai: [null, null], roundLimit: DUEL_ROUNDS, commands: [FIRST_COMMANDS, FIRST_COMMANDS], weather });
  if (banned?.slot === TRAIT) unitOf(state, banned.id)!.masked = true;
  else if (banned) unitOf(state, banned.id)!.skills[banned.slot]!.cooldown = 999;
  while (state.winner === null) {
    const unit = activeUnit(state)!;
    const word = chooseCommand(state, unit);
    if (word) {
      state = applyAction(state, unit.side, { type: 'command', commandId: word.id, target: word.target }).state;
      continue;
    }
    const { action } = lean?.id === unit.id ? leaning(state, lean) : chooseIntent(state, unit, 'elite', 0);
    if (watch?.id === unit.id) {
      watch.turns += 1;
      unit.skills.forEach(({ id, cooldown }, slot) => {
        if (!cooldown && !conditionOf(unit, 'muffled')) watch.ready[slot]! += 1;
        if (action.type === 'skill' && action.skillId === id) watch.used[slot]! += 1;
      });
    }
    const step = applyAction(state, unit.side, action);
    state = step.state;
    for (const event of step.events) if (event.t === 'reaction') reactions[unitOf(state, event.by)!.side] += 1;
  }
  return state;
}
// Likes one ability more than the AI does
function leaning(state: BattleState, { slot, by }: { slot: number; by: number }) {
  const unit = activeUnit(state)!;
  const worth = ({ action, score }: Option) => score + (action.type === 'skill' && action.skillId === unit.skills[slot]!.id ? by : 0);
  return optionsFor(state, unit, 'elite').reduce((best, option) => (worth(option) > worth(best) ? option : best));
}
const other = (rng: RngHolder, role: Role, not: Species[]) => pick(rng, LINES.filter((species) => species.role === role && !not.includes(species)));

const ranOut = (state: BattleState) => alive(state, 0).length > 0 && alive(state, 1).length > 0;
interface Result { won: boolean; rounds: number; late: boolean }
// The same company on both sides, one place differs
interface Twist { rival?: Species; banned?: number; lean?: { slot: number; by: number }; watch?: Watch }
function mirrored(seed: number, line: Species, { rival: chosen, banned, lean, watch }: Twist = {}): Result {
  const rng = { rng: seed * 7919 + line.id };
  const rival = chosen ?? (banned === undefined && !lean ? other(rng, line.role, [lineOf(line.kit)]) : line);
  const company = ROLES.filter((role) => role !== line.role).map((role) => other(rng, role, [line, rival]));
  const side = (seed % 2) as Side;
  const [mine, theirs] = [[line, ...company], [rival, ...company]].map((team) => team.map(duelSetup)) as [UnitSetup[], UnitSetup[]];
  const id = side === 0 ? 'a0' : 'b0';
  if (watch) watch.id = id;
  const end = play({ seed, teams: side === 0 ? [mine, theirs] : [theirs, mine], watch, banned: banned === undefined ? undefined : { id, slot: banned }, lean: lean && { id, ...lean } });
  return { won: end.winner === side, rounds: end.round, late: ranOut(end) };
}

interface LineRow { kit: KitId; wins: number; rounds: number; late: number; ready: number[]; used: number[]; turns: number }
function lines(own: Species[]): LineRow[] {
  return own.map((line) => {
    const watch: Watch = { id: '', ready: [0, 0, 0], used: [0, 0, 0], turns: 0 };
    let [wins, rounds, late] = [0, 0, 0];
    for (let seed = 1; seed <= RUNS; seed++) {
      const result = mirrored(seed, line, { watch });
      wins += Number(result.won);
      rounds += result.rounds;
      late += Number(result.late);
    }
    return { kit: line.kit, wins, rounds, late, ready: watch.ready, used: watch.used, turns: watch.turns };
  });
}
interface AbilityRow { kit: KitId; without: number[] }
// Against its own twin, which plays as usual
const twins = (line: Species, twist: Twist) => { let wins = 0; for (let seed = 1; seed <= RUNS; seed++) wins += Number(mirrored(seed, line, twist).won); return wins; };
const abilities = (own: Species[]): AbilityRow[] => own.map((line) => ({ kit: line.kit, without: [...SLOTS, 'trait'].map((_, banned) => twins(line, { banned })) }));
const LEAN = 0.06;
const leanings = (own: Species[]): AbilityRow[] => own.map((line) => ({ kit: line.kit, without: [0, 2].flatMap((slot) => [LEAN, -LEAN].map((by) => twins(line, { lean: { slot, by } }))) }));

interface FormRow { name: string; first: string; field: number; late: number; duel: number | null }
const FORMS = named(SPECIES);
const firstOf = ({ kit }: Species) => SPECIES.find((species) => species.kit === kit)!;
// Against other families, and against its own first form
const forms = (own: Species[]): FormRow[] => own.map((form) => {
  const first = firstOf(form);
  const results = Array.from({ length: RUNS }, (_, i) => mirrored(i + 1, form));
  return {
    name: form.name, first: first.name, field: results.filter(({ won }) => won).length, late: results.filter(({ late }) => late).length,
    duel: form === first ? null : twins(form, { rival: first }),
  };
});

interface CompanyRow { name: string; beside: number; against: number; count: number }
// A trio with the form against the same trio with somebody else of its role
function company(own: Species[]): CompanyRow[] {
  return own.map((form) => {
    const mates = LINES.filter((species) => species.role !== form.role);
    let [beside, against] = [0, 0];
    for (let seed = 1; seed <= RUNS; seed++) {
      const rng = { rng: seed * 7919 + form.id };
      const pair = ROLES.filter((role) => role !== form.role).map((role) => pick(rng, mates.filter((species) => species.role === role)));
      const rivals = [other(rng, form.role, [form]), other(rng, pair[0]!.role, pair), other(rng, pair[1]!.role, pair)];
      const side = (seed % 2) as Side;
      const fight = (first: Species) => {
        const [mine, theirs] = [[first, ...pair].map(duelSetup), rivals.map(duelSetup)];
        return play({ seed, teams: side === 0 ? [mine, theirs] : [theirs, mine] }).winner === side;
      };
      beside += Number(fight(form));
      against += Number(fight(other(rng, form.role, [form, rivals[0]!])));
    }
    return { name: form.name, beside, against, count: RUNS };
  });
}

interface TeamRow { name: string; wins: number; count: number; late: number; reactions: number }
// Equal power on both sides, only the idea differs
function synergy(own: Archetype[]): TeamRow[] {
  return own.map(({ name, slots }) => {
    let [wins, late, seen] = [0, 0, 0];
    for (let seed = 1; seed <= RUNS; seed++) {
      const rng = { rng: seed * 7919 };
      const chosen: Species[] = [];
      for (const wanted of slots) chosen.push(pick(rng, LINES.filter((species) => !chosen.includes(species) && (wanted?.(species) ?? true))));
      const roles = chosen.map(({ role }) => role);
      const rivals: Species[] = [];
      // The same roles, or the crew bonus would decide
      for (const role of roles) rivals.push(other(rng, role, rivals));
      const side = (seed % 2) as Side;
      const [mine, theirs] = [chosen.map(duelSetup), rivals.map(duelSetup)];
      const end = play({ seed, teams: side === 0 ? [mine, theirs] : [theirs, mine] });
      wins += Number(end.winner === side);
      late += Number(ranOut(end));
      seen += reactions[side];
      reactions = [0, 0];
    }
    return { name, wins, count: RUNS, late, reactions: seen };
  });
}

interface WeatherRow { id: WeatherId; under: number; clear: number; count: number }
// The same fight under a sky one side likes, and under a clear one
function skies(own: WeatherId[]): WeatherRow[] {
  return own.map((id) => {
    const likes = ({ elements }: Species) => elements.some((element) => WEATHERS[id].elements.includes(element));
    let [under, clear] = [0, 0];
    for (let seed = 1; seed <= RUNS; seed++) {
      const rng = { rng: seed * 7919 };
      const odd = pick(rng, ROLES);
      const crew = ROLES.map((role) => pick(rng, LINES.filter((species) => species.role === role && likes(species) === (role !== odd))));
      const rivals = ROLES.map((role) => pick(rng, LINES.filter((species) => species.role === role && !likes(species))));
      const side = (seed % 2) as Side;
      const [mine_, theirs] = [crew.map(duelSetup), rivals.map(duelSetup)];
      const teams: Fight['teams'] = side === 0 ? [mine_, theirs] : [theirs, mine_];
      under += Number(play({ seed, teams, weather: id }).winner === side);
      clear += Number(play({ seed, teams }).winner === side);
    }
    return { id, under, clear, count: RUNS };
  });
}

const share = (part_: number, whole: number) => `${((100 * part_) / Math.max(1, whole)).toFixed(0)}%`;
const mine = <T>(list: T[]) => ({ index, of }: { index: number; of: number }) => list.filter((_, i) => i % of === index);
async function main() {
  const args = [scope, String(RUNS), ...(NAMED ? [NAMED.join(',')] : [])];
  if (scope === 'lines') {
    const rows = await sharded(args, part, (shard) => lines(mine(named(LINES))(shard)));
    for (const { kit, wins, rounds, late, ready, used, turns } of rows?.sort((a, b) => b.wins - a.wins) ?? []) {
      const { role, name } = lineOf(kit);
      const skills = skillsFor(lineOf(kit));
      const uses = SLOTS.map((_, slot) => `${skills[slot]!.name} ${share(used[slot]!, ready[slot]!)}`.padEnd(24)).join('');
      console.log(name.padEnd(14), role.padEnd(8), share(wins, RUNS).padEnd(5), `${(rounds / RUNS).toFixed(1)}r`.padEnd(6), `late ${share(late, RUNS)}`.padEnd(9), `plain ${share(turns - used.reduce((a, b) => a + b, 0), turns)}`.padEnd(10), uses);
    }
  } else if (scope === 'forms') {
    const rows = await sharded(args, part, (shard) => forms(mine(FORMS)(shard)));
    const order = ({ name }: FormRow) => FORMS.findIndex((form) => form.name === name);
    for (const { name, first, field, late, duel } of rows?.sort((a, b) => order(a) - order(b)) ?? []) console.log(name.padEnd(14), `other families ${share(field, RUNS)}`.padEnd(22), `late ${share(late, RUNS)}`.padEnd(10), duel === null ? '' : `${first} ${share(duel, RUNS)}`);
  } else if (scope === 'abilities') {
    const rows = await sharded(args, part, (shard) => abilities(mine(named(LINES))(shard)));
    for (const { kit, without } of rows ?? []) console.log(lineOf(kit).name.padEnd(14), [...SLOTS, 'trait'].map((slot, i) => `without ${slot} ${share(without[i]!, RUNS)}`.padEnd(26)).join(''));
  } else if (scope === 'leanings') {
    const rows = await sharded(args, part, (shard) => leanings(mine(named(LINES))(shard)));
    for (const { kit, without } of rows ?? []) {
      const [knack, , signature] = skillsFor(lineOf(kit));
      console.log(lineOf(kit).name.padEnd(14), [knack, signature].map(({ name }, i) => `${name}: more ${share(without[i * 2]!, RUNS)}, less ${share(without[i * 2 + 1]!, RUNS)}`.padEnd(46)).join(''));
    }
  } else if (scope === 'weather') {
    const rows = await sharded(args, part, (shard) => skies(mine(Object.keys(WEATHERS) as WeatherId[])(shard)));
    for (const { id, under, clear, count } of rows ?? []) console.log(WEATHERS[id].name.padEnd(14), `wins under it ${share(under, count)}`.padEnd(20), `under a clear sky ${share(clear, count)}`);
  } else if (scope === 'company') {
    const rows = await sharded(args, part, (shard) => company(mine(named(LINES))(shard)));
    for (const { name, beside, against, count } of rows ?? []) console.log(name.padEnd(14), `team with it ${share(beside, count)}`.padEnd(20), `same team without it ${share(against, count)}`);
  } else {
    const rows = await sharded(args, part, (shard) => synergy(mine(ARCHETYPES.filter(({ name }) => !NAMED || NAMED.some((text) => name.toLowerCase().includes(text))))(shard)));
    for (const { name, wins, count, late, reactions: seen } of rows ?? []) console.log(name.padEnd(42), `wins ${share(wins, count)}`.padEnd(10), `late ${share(late, count)}`.padEnd(9), `reactions ${(seen / count).toFixed(1)}`);
  }
}
await main();
