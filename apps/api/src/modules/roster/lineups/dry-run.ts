import { setImmediate as breathe } from 'node:timers/promises';
import type { BattleEvent, CommandId, DryRunView, Element, Tier } from '@hollowtide/contracts';
import { defenceProfile } from '../../../content/elements.js';
import { applyAction, createBattle } from '../../../engine/battle.js';
import { buildEnemies, buildFight } from '../../../engine/enemies.js';
import { sensibleHand } from '../../../engine/hand.js';
import type { Pilot } from '../../../engine/pilot.js';
import type { RngHolder } from '../../../engine/rng.js';
import { activeUnit } from '../../../engine/rules.js';
import type { BattleState, Grade, UnitSetup } from '../../../engine/types.js';
import type { Foes } from '../scout.js';
import { listed, teamView } from '../team.js';

export interface DryRun { team: UnitSetup[]; foes: Foes; level?: number; commands: CommandId[] | null }

const FIGHTS = 12;
const BUDGET = 380;
const LONGEST = 160;
const TRIO = 3;
// As tough as High Stakes, or every rehearsal would end the same
const TOUGH = { strength: 1.15, bulk: 1.2, guard: 4 };
const ONE_BIG_THING = { strength: 1.45, bulk: 5, guard: 6 };

const levelOf = (team: UnitSetup[]) => Math.round(team.reduce((sum, { level }) => sum + level, 0) / team.length);
const tiersAt = (level: number): [Tier, Tier] => (level < 14 ? [2, 4] : level < 40 ? [3, 6] : [4, 7]);
const ranksAt = (level: number) => (level < 14 ? 1 : level < 40 ? 2 : 4);

// The kinds that were asked for, or whoever comes along
function opponents(rng: RngHolder, turn: number, { team, foes, level = levelOf(team) }: DryRun): { foes: UnitSetup[]; grade: Grade } {
  if (!foes.length) return { grade: 'elite', foes: buildEnemies(rng, 'highStakes', team) };
  const slot = (elements: Element[]) => ({ elements, tiers: tiersAt(level) });
  // Only one kind means one big thing
  const [{ strength, bulk, guard }, count] = foes.length === 1 ? [ONE_BIG_THING, 1] : [TOUGH, TRIO];
  const slots = Array.from({ length: count }, (_, i) => slot(foes[(turn + i) % foes.length]!));
  const setups = buildFight(rng, { grade: 'elite', level, strength, guard, skillRank: ranksAt(level), foes: slots }, team);
  return { grade: 'elite', foes: setups.map((foe) => ({ ...foe, stats: { ...foe.stats, hp: Math.round(foe.stats.hp * bulk) } })) };
}

interface Bout { won: boolean; rounds: number; fallen: string[]; events: BattleEvent[]; state: BattleState }
function fightOnce(run: DryRun, seed: number, turn: number, pilot: Pilot): Bout {
  const { foes, grade } = opponents({ rng: seed }, turn, run);
  const start = createBattle({ seed, teams: [run.team, foes], ai: [null, grade], commands: [run.commands, null] });
  const events = [...start.events];
  let { state } = start;
  for (let i = 0; state.winner === null && i < LONGEST; i++) {
    const next = applyAction(state, 0, pilot(state, activeUnit(state)!, 'balanced'));
    state = next.state;
    events.push(...next.events);
  }
  const own = new Map(state.units.filter(({ side }) => side === 0).map(({ id, creatureId }) => [id, creatureId!]));
  const fallen = [...new Set(events.flatMap((event) => (event.t === 'faint' ? own.get(event.unit) ?? [] : [])))];
  return { won: state.winner === 0, rounds: state.round, fallen, events, state };
}

interface Seen { reactions: number; weak: number; hits: number; harm: Map<string, Map<Element, number>> }
// What the fights were made of
function watch(bouts: Bout[]): Seen {
  const seen: Seen = { reactions: 0, weak: 0, hits: 0, harm: new Map() };
  for (const { events, state } of bouts) {
    const own = new Map(state.units.filter(({ side }) => side === 0).map(({ id, creatureId }) => [id, creatureId!]));
    let element: Element | null = null;
    for (const event of events) {
      if (event.t === 'move') element = own.has(event.unit) ? null : event.element;
      if (event.t === 'reaction' && own.has(event.by)) seen.reactions += 1;
      if (event.t !== 'damage') continue;
      const struck = own.get(event.unit);
      if (!struck) { seen.hits += 1; seen.weak += Number(event.effect === 'weak'); continue; }
      if (!element) continue;
      const by = seen.harm.get(struck) ?? new Map<Element, number>();
      by.set(element, (by.get(element) ?? 0) + event.amount);
      seen.harm.set(struck, by);
    }
  }
  return seen;
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const SHARES: [from: number, text: string][] = [[0.9, 'One slipped away.'], [0.65, 'Good odds, but no promise.'], [0.4, 'It could go either way.'], [0, 'It can be done, and that is all there is to say for it.']];
function verdictOf(bouts: Bout[], rounds: number | null): string {
  const [count, won] = [bouts.length, bouts.filter((bout) => bout.won).length];
  if (won === 0) return `Won none of ${count}. Better to learn that here than out there.`;
  const pace = `in about ${rounds} ${rounds === 1 ? 'round' : 'rounds'}`;
  if (won === count) return `Won ${count === 1 ? 'the one there was time for' : `all ${count}`}, ${pace}, and these were tough ones.`;
  return `Won ${won} of ${count}, ${pace}. ${SHARES.find(([from]) => won / count >= from)![1]}`;
}

const OFTEN = 0.4;
const SAFE = 0.9;
const LONG = 11;
const FEW_WEAK = 0.15;
// One thing that was really seen, the worst first
function adviceOf({ team }: DryRun, bouts: Bout[], seen: Seen, rounds: number | null): string | null {
  const nameOf = (id: string) => team.find(({ creatureId }) => creatureId === id)!.name;
  const firsts = [...Map.groupBy(bouts.flatMap(({ fallen }) => fallen.slice(0, 1)), (id) => id)].sort(([, a], [, b]) => b.length - a.length);
  const [first] = firsts;
  const share = bouts.filter(({ won }) => won).length / bouts.length;
  if (share < SAFE && first && first[1].length >= bouts.length * OFTEN) return fallOf(team.find(({ creatureId }) => creatureId === first[0])!, first[1].length, bouts.length, seen);
  const [missed] = teamView(team).bonds.filter(({ kind, from, to }) => kind === 'reaction' && to.some((name) => !from.includes(name)));
  if (missed && !seen.reactions) return `${missed.name} never happened once. ${listed(missed.from)} has to go before ${listed(missed.to.filter((name) => !missed.from.includes(name)))}, and at the same foe.`;
  if (share < SAFE && seen.weak < seen.hits * FEW_WEAK) return 'Hardly anything landed on a weak spot. Somebody of another element would change that.';
  if (rounds !== null && rounds >= LONG) return 'The fights took their time, and every round after the eighth hurts more. Somebody who strikes hard would shorten them.';
  return first && share >= SAFE && first[1].length >= bouts.length * OFTEN ? `If it goes wrong, it goes wrong with ${nameOf(first[0])}. Keep an eye on that one.` : null;
}
function fallOf({ creatureId, name, elements }: UnitSetup, times: number, fights: number, { harm }: Seen): string {
  const [worst] = [...(harm.get(creatureId!) ?? new Map<Element, number>())].sort(([, a], [, b]) => b - a);
  const start = `${name} fell first in ${times} of ${fights}.`;
  if (worst && defenceProfile(elements).weakTo.includes(worst[0])) return `${start} ${worst[0][0]!.toUpperCase()}${worst[0].slice(1)} did most of it, and that is what it fears. Try somebody who does not.`;
  return `${start} ${worst ? `Mostly it was ${worst[0]}. ` : ''}Let it guard when things look bad, or put somebody in front of it.`;
}

// The same question always gets the same answer
export function seedOf(run: DryRun): number {
  const text = JSON.stringify([run.team.map(({ creatureId, stats, skillRanks, perks }) => [creatureId, stats, skillRanks, perks]), run.foes, run.level, run.commands]);
  let seed = 2_166_136_261;
  for (let i = 0; i < text.length; i++) seed = Math.imul(seed ^ text.charCodeAt(i), 16_777_619);
  return (seed >>> 0) % 1_000_000_007;
}

export interface Watch { pilot?: Pilot; budget?: number }
export async function rehearse(run: DryRun, { pilot = sensibleHand, budget = BUDGET }: Watch = {}): Promise<DryRunView> {
  const seed = seedOf(run);
  const bouts: Bout[] = [];
  let spent = 0;
  for (let turn = 0; turn < FIGHTS && (turn === 0 || spent + spent / turn <= budget); turn++) {
    const start = performance.now();
    bouts.push(fightOnce(run, seed + turn * 104_729, turn, pilot));
    spent += performance.now() - start;
    // Others want an answer too
    await breathe();
  }
  const won = bouts.filter((bout) => bout.won);
  const rounds = won.length ? Math.round(mean(won.map((bout) => bout.rounds))) : null;
  return {
    fights: bouts.length, won: won.length, rounds,
    falls: run.team.map(({ creatureId, name }) => ({ id: creatureId!, name, share: Math.round((100 * bouts.filter(({ fallen }) => fallen.includes(creatureId!)).length) / bouts.length) / 100 })),
    text: verdictOf(bouts, rounds), advice: adviceOf(run, bouts, watch(bouts), rounds),
  };
}
