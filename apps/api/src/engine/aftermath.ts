import { applyCondition, endConditions, endPromises } from './ailments.js';
import { bossFalls, bossPhase } from './bosses.js';
import { expectedDamage } from './damage.js';
import { alive, conditionOf, elementOf, foeOf, foesOf, mates, stampOf } from './rules.js';
import { bearer, rulesOf, tipsNow, traitWorks } from './traits.js';
import type { Scene, Side, Unit } from './types.js';
import { addBarrier, addMomentum, byOf, loseHealth, MOMENTUM } from './vitals.js';

const LIFELINE_AT = 0.35;
const GRIEF_TURNS = 2;

// A fuse outlives its bearer
function passFuse(scene: Scene, unit: Unit) {
  const fuse = conditionOf(unit, 'fuse');
  const heirs = alive(scene.state, unit.side).filter((mate) => !conditionOf(mate, 'fuse'));
  if (!fuse || !heirs.length) return;
  const heir = heirs.reduce((best, mate) => (mate.hp > best.hp ? mate : best));
  heir.conditions.push({ ...fuse, since: stampOf(scene.state) });
  scene.events.push({ t: 'condition', unit: heir.id, id: 'fuse', turns: fuse.turns });
}

// Once, and only until somebody finishes it
function tipOver(scene: Scene, unit: Unit) {
  unit.spent.push('tipsOver');
  Object.assign(unit, { hp: 1, barrier: 0, taunting: false, hidden: false, covering: null, extraTurn: false });
  traitWorks(scene, unit);
  scene.events.push({ t: 'tip', unit: unit.id, up: false, hp: unit.hp });
  applyCondition(scene, unit, { id: 'tipped', turns: 0 }, unit);
}

function faint(scene: Scene, unit: Unit) {
  const { state, events } = scene;
  const killer = state.units.find(({ id }) => id === unit.hurtBy);
  passFuse(scene, unit);
  endConditions(scene, unit, ({ tied }) => Boolean(tied));
  Object.assign(unit, { fainted: true, late: [], intent: null, status: null, conditions: [], taunting: false, hidden: false, covering: null, next: null, barrier: 0 });
  for (const other of state.units) if (other.luredTo === unit.id) other.luredTo = null;
  endPromises(scene, unit);
  events.push({ t: 'faint', unit: unit.id, ...byOf(killer) });
  addMomentum(scene, unit.side, MOMENTUM.allyLost);
  addMomentum(scene, foeOf(unit.side), MOMENTUM.knockout);
  bossFalls(scene, unit);
}
function lastWords(scene: Scene, unit: Unit) {
  const { lastWord } = rulesOf(unit);
  if (lastWord) {
    traitWorks(scene, unit);
    for (const foe of foesOf(scene.state, unit)) loseHealth(scene, foe, expectedDamage(scene.state, unit, foe, { element: elementOf(unit), power: lastWord, borrowed: true, inside: true }), { source: 'fuse', by: unit });
  }
  for (const mate of mates(scene.state, unit)) {
    const { mourners } = rulesOf(mate);
    if (!mourners) continue;
    traitWorks(scene, mate);
    for (const other of alive(scene.state, unit.side)) applyCondition(scene, other, { id: 'atkUp', turns: GRIEF_TURNS, amount: mourners }, mate);
  }
}
function lifelines(scene: Scene) {
  for (const unit of scene.state.units) {
    if (unit.hp <= 0 || unit.hp >= unit.maxHp * LIFELINE_AT || unit.spent.includes('lifeline')) continue;
    const helper = bearer(scene.state, unit.side, 'lifeline');
    if (!helper) continue;
    unit.spent.push('lifeline');
    traitWorks(scene, helper);
    addBarrier(scene, unit, rulesOf(helper).lifeline!, helper);
  }
}

// Faints can cause more faints
export function settle(scene: Scene) {
  const { state, events } = scene;
  let last: Side | null = null;
  for (let fallen = next(); fallen; fallen = next()) {
    if (tipsNow(fallen)) { tipOver(scene, fallen); continue; }
    last = fallen.side;
    faint(scene, fallen);
    lastWords(scene, fallen);
  }
  function next() { return state.units.find((unit) => unit.hp <= 0 && !unit.fainted); }
  lifelines(scene);
  bossPhase(scene);
  if (state.winner !== null) return;
  const [mine, theirs] = [alive(state, 0).length, alive(state, 1).length];
  if (mine && theirs) return;
  // Both down: a player beats the AI, between people the last to fall wins
  const betweenEquals = Boolean(state.ai[0]) === Boolean(state.ai[1]);
  state.winner = mine ? 0 : theirs ? 1 : betweenEquals ? last! : 0;
  events.push({ t: 'end', winner: state.winner });
}
