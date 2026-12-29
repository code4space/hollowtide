import { passiveShare } from '../content/skills.js';
import { ageConditions, cure, endConditions, endPromises, tickAmount } from './ailments.js';
import { runEffects } from './effects/index.js';
import { bossRound, poisonTicked, slowestFirst } from './bosses.js';
import { gatherResolve } from './captain.js';
import { averageDamage } from './damage.js';
import { planFor } from './ai.js';
import { plannedIntent } from './drills/plans.js';
import { setOrder } from './order.js';
import { blockerOf, quirksRound } from './quirks/habits.js';
import { chance } from './rng.js';
import { alive, barOf, conditionOf, elementOf, foeOf, foesOf, leadOf, pressureOf, stampOf, standing, unitOf, weakestOf } from './rules.js';
import { settle } from './aftermath.js';
import { gather } from './stacks.js';
import { floorOf, isScripted, scriptIntent, sleeperOrder, sleeperTurn } from './sleepers/index.js';
import { summonsAct } from './summons.js';
import { bearer, heldShare, isOut, rulesOf, traitWorks } from './traits.js';
import type { LateMove, Scene, Side, Unit } from './types.js';
import { addBarrier, heal, loseHealth, stand } from './vitals.js';
import { ageWeather } from './weather.js';

export const ROUND_LIMIT = 30;

// What teammates get from a stove
const WARMTH = 0.5;

function timeIsUp({ state, events }: Scene) {
  const share = (side: Side) => alive(state, side).reduce((sum, u) => sum + u.hp / u.maxHp, 0);
  // Outlasting a Warden is not beating it
  const lead = leadOf(state);
  const wardenHolds = lead !== null && standing(state, lead);
  state.winner = !wardenHolds && share(0) >= share(1) ? 0 : 1;
  events.push({ t: 'end', winner: state.winner });
}
// A reader of the sky warns whoever the foes are after
const FEARED = { low: 1, medium: 2, high: 3 };
function foretell(scene: Scene) {
  const { state } = scene;
  for (const side of [0, 1] as Side[]) {
    const seer = bearer(state, side, 'foresees');
    if (!seer) continue;
    const aimedAt = (unit: Unit) => foesOf(state, unit).reduce((sum, { intent }) => sum + (intent && 'target' in intent.action && intent.action.target === unit.id ? FEARED[intent.danger] : 0), 0);
    const team = alive(state, side);
    const most = Math.max(...team.map(aimedAt));
    traitWorks(scene, seer);
    addBarrier(scene, weakestOf(team.filter((unit) => aimedAt(unit) === most))!, rulesOf(seer).foresees!, seer);
  }
}
// What starts here counts the first turn
const BEFORE_TURNS = -1;
export function startRound(scene: Scene): boolean {
  const { state, events } = scene;
  if (state.round >= (state.roundLimit ?? ROUND_LIMIT)) { timeIsUp(scene); return false; }
  state.round += 1;
  state.turn = BEFORE_TURNS;
  events.push({ t: 'round', round: state.round });
  const pressure = pressureOf(state);
  if (pressure) events.push({ t: 'pressure', percent: Math.round(pressure * 100) });
  ageWeather(scene);
  bossRound(scene);
  gatherResolve(scene);
  quirksRound(scene);
  summonsAct(scene);
  settle(scene);
  state.turn = 0;
  if (state.winner !== null) return false;
  setOrder(state, slowestFirst(state));
  for (const unit of state.units) {
    if (unit.sleepWard > 0) unit.sleepWard -= 1;
    const grade = state.ai[unit.side];
    const willAct = unit.hp > 0 && !unit.broken && !isOut(unit);
    unit.intent = !grade || !willAct ? null : isScripted(unit) ? scriptIntent(state, unit) : plannedIntent(state, unit) ?? planFor(state, unit, grade);
  }
  sleeperOrder(scene);
  foretell(scene);
  return true;
}

function recover(scene: Scene, unit: Unit) {
  const { state } = scene;
  const regrowth = conditionOf(unit, 'regen');
  if (unit.role === 'Support' && unit.hp < unit.maxHp) heal(scene, unit, unit.maxHp * passiveShare('Support', unit.perks?.passive));
  if (regrowth && unit.hp < unit.maxHp) heal(scene, unit, unit.maxHp * regrowth.amount, unitOf(state, regrowth.by) ?? unit);
  const { springs = 0, sings, hoards } = rulesOf(unit);
  if (hoards) gather(scene, unit, 'battery', hoards.each, hoards.upTo);
  const share = springs + (sings ? heldShare(unit, sings) : 0);
  if (!share || !alive(state, unit.side).some((mate) => mate.hp < mate.maxHp)) return;
  traitWorks(scene, unit);
  for (const mate of alive(state, unit.side)) if (mate.hp < mate.maxHp) heal(scene, mate, mate.maxHp * share, unit);
}
// It slept on purpose, and is up in time
function wakeUp(scene: Scene, unit: Unit) {
  const { soundSleep } = rulesOf(unit);
  if (!soundSleep || unit.status?.kind !== 'sleep' || unit.hp <= 0) return;
  cure(scene, unit);
  traitWorks(scene, unit);
  if (unit.hp < unit.maxHp) heal(scene, unit, unit.maxHp * soundSleep.heals);
}
function rightItself(scene: Scene, unit: Unit) {
  if (!conditionOf(unit, 'tipped') || unit.hp <= 0) return;
  unit.hp = Math.min(unit.maxHp, unit.hp + Math.round(unit.maxHp * (rulesOf(unit).tipsOver ?? 0)));
  scene.events.push({ t: 'tip', unit: unit.id, up: true, hp: unit.hp });
  endConditions(scene, unit, ({ id }) => id === 'tipped');
}
// What it lit a turn ago goes off, asleep or not
const aimedLate = (scene: Scene, unit: Unit, { target, style }: LateMove) => {
  const foes = foesOf(scene.state, unit);
  const aimed = foes.find(({ id }) => id === target) ?? foes.reduce<Unit | undefined>((best, foe) => (!best || foe.hp > best.hp ? foe : best), undefined);
  return aimed && (style === 'area' ? aimed : blockerOf(scene, aimed));
};
function goOff(scene: Scene, unit: Unit) {
  const { late = [] } = unit;
  if (!late.length || unit.hp <= 0) return;
  unit.late = [];
  endConditions(scene, unit, ({ id }) => id === 'lit');
  for (const move of late) {
    const target = aimedLate(scene, unit, move);
    if (!target || unit.hp <= 0) return;
    const { name, style, element, boost, effects } = move;
    scene.events.push({ t: 'move', unit: unit.id, id: move.id ?? name, name, target: style === 'area' ? null : target.id, style, element });
    runEffects({ scene, user: unit, target, element, boost, name, dodged: false, skilled: false }, effects);
  }
}
// Strikes whoever really gets to act first in a later round
function lightning(scene: Scene, unit: Unit) {
  const { state } = scene;
  for (const caller of state.units) {
    const storm = conditionOf(caller, 'storm');
    if (!storm || unit.hp <= 0 || Math.floor(storm.since / 100) >= state.round) continue;
    endConditions(scene, caller, (condition) => condition === storm);
    loseHealth(scene, unit, averageDamage(state, caller, unit, { element: elementOf(caller), power: storm.amount, borrowed: true, inside: true }), { source: 'storm', by: caller });
  }
}
function wither(scene: Scene, unit: Unit) {
  const seeds = conditionOf(unit, 'seeded');
  if (!seeds) return;
  const planter = unitOf(scene.state, seeds.by);
  const lost = Math.min(unit.hp, Math.max(1, Math.round(barOf(scene.state, unit) * seeds.amount)));
  loseHealth(scene, unit, lost, { source: 'seed', by: planter, piercing: true });
  const heirs = foesOf(scene.state, unit);
  if (heirs.length) heal(scene, weakestOf(heirs)!, lost, planter);
}
// Poison on foes does somebody good
function cheer(scene: Scene, unit: Unit) {
  const doctor = bearer(scene.state, foeOf(unit.side), 'feedsOnPoison');
  const hurt = foesOf(scene.state, unit).filter(({ hp, maxHp }) => hp < maxHp);
  if (!doctor || !hurt.length) return;
  const weakest = weakestOf(hurt)!;
  traitWorks(scene, doctor);
  heal(scene, weakest, weakest.maxHp * rulesOf(doctor).feedsOnPoison!, doctor);
}
function burn(scene: Scene, unit: Unit) {
  const { state, events } = scene;
  const { kind, by } = unit.status!;
  const amount = Math.max(1, Math.round(tickAmount(state, unit, kind)));
  const endures = unit.anchored && unit.hp <= amount;
  unit.hp = endures ? 1 : Math.max(floorOf(state, unit), unit.hp - amount);
  if (by) unit.hurtBy = by;
  events.push({ t: 'tick', unit: unit.id, amount, hp: unit.hp, kind, ...(by && { by }) });
  if (endures) events.push({ t: 'effect', unit: unit.id, name: 'endured' });
  if (kind === 'poison') { cheer(scene, unit); return poisonTicked(scene, unit, amount); }
  for (const side of [0, 1] as Side[]) {
    const stove = bearer(state, side, 'feedsOnBurns');
    if (!stove || !alive(state, side).some(({ hp, maxHp }) => hp < maxHp)) continue;
    traitWorks(scene, stove);
    for (const mate of alive(state, side)) if (mate.hp < mate.maxHp) heal(scene, mate, mate.maxHp * rulesOf(stove).feedsOnBurns! * (mate === stove ? 1 : WARMTH), stove);
  }
}

export function beginTurn(scene: Scene, unit: Unit): boolean {
  const { state, events } = scene;
  events.push({ t: 'turn', unit: unit.id });
  Object.assign(unit, { taunting: false, hidden: false, covering: null });
  unit.guarding = false;
  const downed = sleeperTurn(scene, unit);
  endPromises(scene, unit);
  if (unit.barrierRound < state.round) unit.barrier = Math.min(unit.barrier, Math.round(unit.maxHp * (rulesOf(unit).keepsBarrier ?? 0)));
  rightItself(scene, unit);
  for (const skill of unit.skills) if (skill.cooldown > 0) skill.cooldown -= 1;
  wakeUp(scene, unit);
  recover(scene, unit);
  wither(scene, unit);

  let blocked: 'broken' | 'sleep' | 'shock' | 'held' | null = conditionOf(unit, 'held') ? 'held' : null;
  if (unit.broken && unit.hp > 0) {
    blocked = 'broken';
    // It stays down for the round if it fell just now
    if (!downed) {
      unit.guard = unit.maxGuard;
      stand(scene, unit);
    }
  }
  if (unit.status && unit.hp > 0) {
    const { kind } = unit.status;
    if (kind === 'burn' || kind === 'poison') burn(scene, unit);
    // Poison in cold blood works twice as hard
    if (unit.status.cold && unit.hp > 0) burn(scene, unit);
    if (kind === 'sleep') blocked ??= 'sleep';
    if (kind === 'shock' && chance(state, 0.25)) blocked ??= 'shock';
    if (--unit.status.turns <= 0) cure(scene, unit);
  }
  unit.anchored = false;
  goOff(scene, unit);
  if (blocked) {
    endConditions(scene, unit, ({ id }) => id === 'rolling' || id === 'tune');
    if (unit.hp > 0) events.push({ t: 'skip', unit: unit.id, reason: blocked });
  } else lightning(scene, unit);
  return !blocked;
}

// A fuse goes off as its bearer's turn ends
function fuses(scene: Scene, unit: Unit) {
  const fuse = conditionOf(unit, 'fuse');
  if (!fuse || fuse.turns > 1 || fuse.since === stampOf(scene.state)) return;
  const planter = unitOf(scene.state, fuse.by);
  endConditions(scene, unit, (condition) => condition === fuse);
  if (planter) loseHealth(scene, unit, averageDamage(scene.state, planter, unit, { element: elementOf(planter), power: fuse.amount, borrowed: true, inside: true }), { source: 'fuse', by: planter });
}
export function endTurn(scene: Scene, unit: Unit) {
  const { state } = scene;
  if (unit.hp > 0) { fuses(scene, unit); ageConditions(scene, unit); }
  unit.luredTo = null;
  unit.actedAt = stampOf(state);
  state.turn += 1;
  state.turnStarted = false;
  settle(scene);
}
export function openWith(scene: Scene) {
  for (const unit of scene.state.units) {
    const { opensWith, steadfast, swift, lateStart } = rulesOf(unit);
    // Extra Guard and speed are plain to see
    if (steadfast || swift || lateStart) traitWorks(scene, unit);
    if (lateStart) unit.place = 'last';
    if (!opensWith) continue;
    traitWorks(scene, unit);
    for (const each of alive(scene.state, unit.side)) addBarrier(scene, each, opensWith, unit);
  }
}
