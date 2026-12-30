import { COATS, FUSE_GROWS } from '../content/conditions.js';
import { REACTION_MOMENTUM, SPLASH_OF_CONDUCT, type ReactionDef } from '../content/reactions.js';
import { SET_UP } from '../content/set-up.js';
import type { DamageSource } from '@hollowtide/contracts';
import { applyCondition, cure, endConditions, inflict, tickAmount } from './ailments.js';
import { critChance, effectOn, expectedDamage, fullChipOf, isWeak, reactionFor, sharedBy, slipChance, type Blow } from './damage.js';
import { bossBroken } from './bosses.js';
import { between, chance, pick } from './rng.js';
import { activeUnit, conditionOf, elementOf, foesOf, unitOf } from './rules.js';
import { quirkStops, quirkStruck } from './quirks/habits.js';
import { breakGlass, catchParts } from './screens.js';
import { keepShown } from './sleepers/index.js';
import { gather, spend } from './stacks.js';
import { bearer, critDamageOf, hitChanges, isCurled, rulesOf, staysUp, traitWorks, wiredTo } from './traits.js';
import type { Scene, Unit } from './types.js';
import { addBarrier, addMomentum, heal, loseHealth, MOMENTUM, store } from './vitals.js';

const COAT_TURNS = 2;
const REEF_GUARD = 1;

export interface Landed { damage: number; weak: boolean; crit: boolean }
interface Manner { source?: DamageSource; answered?: boolean }

// Null means the target slipped it
export function strike(scene: Scene, attacker: Unit, target: Unit, blow: Blow, { source = 'hit', answered = true }: Manner = {}): Landed | null {
  const { state } = scene;
  if (chance(state, slipChance(attacker, target))) { slip(scene, target); return null; }

  const effect = effectOn(attacker, target, blow);
  const weak = isWeak(attacker, target, blow);
  const reaction = reactionFor(target, blow.element);
  const crit = chance(state, critChance(state, attacker, target, blow));
  const chip = fullChipOf(state, attacker, target, blow);
  const damage = Math.max(1, Math.round(expectedDamage(state, attacker, target, blow) * (crit ? critDamageOf(attacker) : 1) * between(state, 0.93, 1.07)));
  for (const { unit } of hitChanges(state, attacker, target)) if (!unit.traitShown) traitWorks(scene, unit);
  const wire = wiredTo(state, target);
  const poisonLeft = target.status?.kind === 'poison' ? target.status.turns * tickAmount(state, target, 'poison') : 0;
  if (reaction) react(scene, attacker, target, reaction);

  const shielded = target.barrier > 0;
  const broken = catchParts(scene, target, damage);
  const { group, share } = sharedBy(state, target);
  for (const unit of group) loseHealth(scene, unit, damage * share, unit === target ? { effect: weak ? 'weak' : effect < 0.95 ? 'resist' : 'normal', crit, source, by: attacker, piercing: blow.piercing } : { source: 'link', by: attacker });
  target.hitIn = state.round;
  if (wire) loseHealth(scene, wire, (damage / (1 - rulesOf(target).wire!)) * rulesOf(target).wire!, { source: 'link', by: target });
  keepCount(scene, attacker, target, blow);
  quirkStruck(scene, target);
  if (broken) breakGlass(scene, broken);
  if (reaction) afterReaction(scene, attacker, target, reaction, damage, poisonLeft);
  if (target.status?.kind === 'sleep') wake(scene, attacker, target);
  else if (!blow.borrowed && attacker.next?.burns) inflict(scene, target, 'burn', attacker);
  else if (!reaction) setUp(scene, attacker, target);
  if (weak) addMomentum(scene, attacker.side, MOMENTUM.weakHit);
  attacker.streak = attacker.streak?.target === target.id ? { target: target.id, hits: attacker.streak.hits + 1 } : { target: target.id, hits: 1 };

  if (answered) answer(scene, attacker, target, damage, shielded);
  if (target.hp > 0) chipGuard(scene, attacker, target, chip);
  afterwards(scene, attacker, target, crit);
  return { damage, weak, crit };
}

// Each hit is a note for one, and an interruption or a rise for the other
function keepCount(scene: Scene, attacker: Unit, target: Unit, { borrowed }: Blow) {
  const { tune } = rulesOf(attacker);
  const { rises } = rulesOf(target);
  if (tune && !borrowed) gather(scene, attacker, 'tune', 1, tune.upTo, true);
  if (rulesOf(target).tune) spend(scene, target, 'tune');
  if (rises && target.hp > 0) gather(scene, target, 'rise', 1, rises);
}

function slip(scene: Scene, target: Unit) {
  scene.events.push({ t: 'miss', unit: target.id });
  if (conditionOf(target, 'evasion')?.readies && !target.next?.crit) store(scene, target, { crit: true });
  const { slipGives } = rulesOf(target);
  if (!slipGives) return;
  traitWorks(scene, target);
  addMomentum(scene, target.side, slipGives);
}

function react(scene: Scene, attacker: Unit, target: Unit, { id, name }: ReactionDef) {
  scene.events.push({ t: 'reaction', unit: target.id, id, name, by: attacker.id });
  if (id !== 'wildfire') cure(scene, target);
  addMomentum(scene, attacker.side, REACTION_MOMENTUM);
}
function afterReaction(scene: Scene, attacker: Unit, target: Unit, { id }: ReactionDef, damage: number, poisonLeft: number) {
  const others = foesOf(scene.state, attacker).filter((foe) => foe !== target);
  if (id === 'wildfire') for (const foe of others) inflict(scene, foe, 'burn', attacker);
  if (id === 'conduct') for (const foe of others) loseHealth(scene, foe, damage * SPLASH_OF_CONDUCT, { source: 'reaction', by: attacker });
  if (id === 'flashpoint' && target.hp > 0) loseHealth(scene, target, poisonLeft, { source: 'reaction', by: attacker });
  // Smoke that was lit keeps on burning
  if (id === 'flashpoint' && bearer(scene.state, attacker.side, 'lights')) inflict(scene, target, 'burn', attacker);
  if (id === 'rudeAwakening') applyCondition(scene, target, { id: 'marked', turns: 2 }, attacker);
}
function setUp(scene: Scene, attacker: Unit, target: Unit) {
  const plan = scene.state.setUps?.[attacker.side];
  if (!plan || target.hp <= 0 || !chance(scene.state, plan.chance)) return;
  const cue = pick(scene.state, plan.cues);
  if (cue === 'marked') applyCondition(scene, target, { id: 'marked', turns: SET_UP.turns }, attacker);
  else inflict(scene, target, cue, attacker, SET_UP.turns);
}
function wake(scene: Scene, attacker: Unit, target: Unit) {
  if (rulesOf(target).soundSleep) return;
  const sandman = bearer(scene.state, attacker.side, 'deepSleep');
  if (!sandman || target.status!.stirred) return cure(scene, target);
  target.status!.stirred = true;
  traitWorks(scene, sandman);
}

// What a struck unit gives back
function answer(scene: Scene, attacker: Unit, target: Unit, damage: number, shielded: boolean) {
  const { state } = scene;
  const thorns = conditionOf(target, 'thorns');
  const fuse = conditionOf(target, 'fuse');
  if (fuse) fuse.amount += FUSE_GROWS;
  if (thorns) {
    loseHealth(scene, attacker, damage * thorns.amount, { source: 'thorns', by: target });
    if (thorns.slows) applyCondition(scene, attacker, { id: 'spdDown', turns: COAT_TURNS }, target);
  }
  const mirror = conditionOf(target, 'mirror');
  if (mirror) {
    endConditions(scene, target, (condition) => condition === mirror);
    loseHealth(scene, attacker, damage * mirror.amount, { source: 'thorns', by: target });
  }
  const { answers, reefBreaks, stores } = rulesOf(target);
  if (stores && target.hp > 0) store(scene, target, { power: Math.min(stores.by, Math.max(0, stores.upTo - (target.next?.power ?? 0))) }, true);
  if (attacker.hp <= 0) return;
  const weaver = unitOf(state, conditionOf(target, 'threads')?.by);
  if (weaver && rulesOf(weaver).sticky) {
    traitWorks(scene, weaver);
    applyCondition(scene, attacker, { id: 'spdDown', turns: COAT_TURNS }, weaver);
  }
  if (reefBreaks && shielded && !target.barrier) {
    traitWorks(scene, target);
    inflict(scene, attacker, 'poison', target);
    chipGuard(scene, target, attacker, REEF_GUARD);
  }
  if (target.hp <= 0) return;
  for (const { id, amount } of target.conditions) {
    const status = COATS[id];
    if (status && chance(state, amount)) inflict(scene, attacker, status, target);
    if (id === 'glare') applyCondition(scene, attacker, { id: 'marked', turns: COAT_TURNS }, target);
  }
  if (!answers || !chance(state, answers.chance)) return;
  if (answers.condition) { traitWorks(scene, target); applyCondition(scene, attacker, { id: answers.condition, turns: COAT_TURNS }, target); }
  else if (inflict(scene, attacker, answers.status!, target)) traitWorks(scene, target);
}
// Once for each action, however many hits it had
export function counter(scene: Scene, attacker: Unit, target: Unit) {
  const stance = conditionOf(target, 'counter');
  if (!stance || target.hp <= 0 || attacker.hp <= 0 || target.broken || target.status?.kind === 'sleep') return;
  strike(scene, target, attacker, { element: elementOf(target), power: stance.amount, borrowed: true }, { source: 'counter', answered: false });
}

export function chipGuard(scene: Scene, attacker: Unit, target: Unit, amount: number) {
  if (!amount || target.broken || target.hp <= 0) return;
  if (isCurled(target)) return traitWorks(scene, target);
  target.guard = Math.max(0, target.guard - amount);
  scene.events.push({ t: 'guard', unit: target.id, guard: target.guard });
  if (target.guard > 0) return keepShown(scene);
  Object.assign(target, { broken: true, next: null, intent: null, hidden: false });
  scene.events.push({ t: 'break', unit: target.id, by: attacker.id });
  keepShown(scene);
  addMomentum(scene, attacker.side, MOMENTUM.break);
  quirkStops(scene, target);
  bossBroken(scene, target);
  const salvager = bearer(scene.state, attacker.side, 'salvages');
  if (!salvager) return;
  traitWorks(scene, salvager);
  addBarrier(scene, salvager, rulesOf(salvager).salvages!);
}

function afterwards(scene: Scene, attacker: Unit, target: Unit, crit: boolean) {
  const { critHeals, anotherTurn } = rulesOf(attacker);
  if (critHeals && crit && attacker.hp > 0) { traitWorks(scene, attacker); heal(scene, attacker, attacker.maxHp * critHeals); }
  if (!anotherTurn || target.hp > 0 || staysUp(scene.state, target) || attacker.hp <= 0 || attacker.spent.includes('anotherTurn') || activeUnit(scene.state) !== attacker) return;
  attacker.spent.push('anotherTurn');
  attacker.extraTurn = true;
  traitWorks(scene, attacker);
  scene.events.push({ t: 'effect', unit: attacker.id, name: 'extraTurn' });
}
