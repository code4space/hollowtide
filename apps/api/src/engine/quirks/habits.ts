import type { QuirkDeed, QuirkId } from '@hollowtide/contracts';
import { COPYCAT, COWARD, HOARDER, HOTHEAD } from '../../content/quirks.js';
import { RANK_BONUS } from '../../content/skills.js';
import { settle } from '../aftermath.js';
import { runEffects } from '../effects/index.js';
import { alive, conditionOf, elementOf, foeOf, foesOf, mates, weakestOf } from '../rules.js';
import { covererOf, targetsFor } from '../targets.js';
import type { Quirk, Scene, TurnAction, Unit } from '../types.js';
import { addMomentum, heal } from '../vitals.js';
import { isAwake, overheard, quirkOf, quirkView } from './read.js';

interface Habit {
  round?: (scene: Scene, unit: Unit, quirk: Quirk) => void;
  struck?: (scene: Scene, unit: Unit, quirk: Quirk) => void;
  // Broken or fallen
  stops?: (scene: Scene, unit: Unit, quirk: Quirk) => void;
  acted?: (scene: Scene, unit: Unit, quirk: Quirk) => void;
  // Somebody on the other side made a move
  watches?: (quirk: Quirk, by: Unit, action: TurnAction) => void;
}
const show = ({ state, events }: Scene, unit: Unit, deed: QuirkDeed, text: string, other?: Unit) =>
  events.push({ t: 'quirk', unit: unit.id, deed, text, quirk: quirkView(state, unit), ...(other && { other: other.id }) });

function spill(scene: Scene, unit: Unit, quirk: Quirk) {
  const { count } = quirk;
  if (!count) return;
  quirk.count = 0;
  show(scene, unit, 'spills', `${count} Momentum spilled`);
  addMomentum(scene, foeOf(unit.side), count);
}

// Your own skill, a little smaller
function repeat(scene: Scene, unit: Unit, quirk: Quirk) {
  const { state } = scene;
  const last = overheard(state, quirk);
  quirk.heard = null;
  if (!last || !isAwake(unit) || conditionOf(unit, 'muffled')) return;
  const { by, skill, rank } = last;
  const open = targetsFor(state, unit);
  const aimed = skill.target === 'enemy' ? open.find((foe) => foe === by) ?? open[0] : skill.target === 'ally' ? weakestOf(alive(state, unit.side)) : unit;
  if (!aimed) return;
  const target = skill.target === 'enemy' ? covererOf(state, aimed) ?? aimed : aimed;
  show(scene, unit, 'copies', `Repeats ${skill.name}`, by);
  scene.events.push({ t: 'move', unit: unit.id, id: skill.id, name: skill.name, target: target === unit ? null : target.id, style: skill.style, element: skill.element });
  const boost = COPYCAT.share * (1 + (rank - 1) * RANK_BONUS);
  runEffects({ scene, user: unit, target, element: skill.element ?? elementOf(unit), boost, name: skill.name, id: skill.id, dodged: false, skilled: false }, skill.effects);
}

const HABITS: Record<QuirkId, Habit> = {
  ringleader: {
    stops: (scene, unit) => { if (mates(scene.state, unit).length) show(scene, unit, 'silenced', 'Nobody listens now'); },
  },
  bodyguard: {
    round: (_, __, quirk) => { quirk.count = 0; },
  },
  hothead: {
    round: (scene, unit, quirk) => {
      if (unit.hitIn >= scene.state.round - 1 || quirk.count >= HOTHEAD.most) return;
      quirk.count += 1;
      show(scene, unit, 'grows', `Temper rising: ${Math.round(quirk.count * HOTHEAD.each * 100)}% harder`);
    },
    struck: (scene, unit, quirk) => {
      if (!quirk.count) return;
      quirk.count = 0;
      if (unit.hp > 0) show(scene, unit, 'cools', 'Cooled down');
    },
  },
  coward: {},
  hoarder: {
    round: (scene, unit, quirk) => {
      if (!isAwake(unit)) return;
      quirk.count += HOARDER.each;
      if (quirk.count < HOARDER.bursts) return show(scene, unit, 'saves', `${quirk.count} Momentum put aside`);
      quirk.count = 0;
      show(scene, unit, 'spends', `Throws in ${HOARDER.bursts} Momentum`);
      addMomentum(scene, unit.side, HOARDER.bursts);
    },
    stops: spill,
  },
  copycat: {
    watches: (quirk, by, action) => { quirk.heard = action.type === 'skill' ? { by: by.id, skill: action.skillId } : null; },
    acted: repeat,
  },
};
type Hook = Exclude<keyof Habit, 'watches'>;
const work = (hook: Hook) => (scene: Scene, unit: Unit) => { if (unit.quirk) HABITS[unit.quirk.id][hook]?.(scene, unit, unit.quirk); };
export const quirkStruck = work('struck');
export const quirkStops = work('stops');

export function quirksRound(scene: Scene) {
  for (const unit of scene.state.units) if (unit.hp > 0) work('round')(scene, unit);
}
export function quirksAct(scene: Scene, unit: Unit, action: TurnAction) {
  for (const foe of foesOf(scene.state, unit)) if (foe.quirk) HABITS[foe.quirk.id].watches?.(foe.quirk, unit, action);
  for (const mate of scene.state.units) if (mate.quirk?.id === 'bodyguard' && mate.quirk.round === scene.state.round) mate.quirk.count = 1;
  if (!unit.quirk || scene.state.winner !== null || unit.hp <= 0) return;
  work('acted')(scene, unit);
  settle(scene);
}

// Whoever really meets a blow meant for the target
export function blockerOf(scene: Scene, target: Unit): Unit {
  const blocker = covererOf(scene.state, target);
  const quirk = blocker && blocker.covering !== target.id ? quirkOf(blocker, 'bodyguard') : undefined;
  if (quirk) {
    quirk.round = scene.state.round;
    show(scene, blocker!, 'steps', 'Steps in front', target);
  }
  return blocker ?? target;
}
export function runAway(scene: Scene, unit: Unit) {
  unit.quirk!.round = scene.state.round;
  Object.assign(unit, { hidden: true, taunting: false });
  show(scene, unit, 'runs', 'Runs behind the others');
  scene.events.push({ t: 'effect', unit: unit.id, name: 'hidden' });
  heal(scene, unit, unit.maxHp * COWARD.heals);
}
