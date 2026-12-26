import { HARROW } from '../../content/sleepers/harrowhull.js';
import { endConditions } from '../ailments.js';
import { alive, conditionOf } from '../rules.js';
import type { Unit } from '../types.js';
import { partOf, regrow, tried } from './common.js';
import type { SleeperRule, Stage } from './kinds.js';

const ARMS = 2;
const isDown = (arm: Unit) => arm.hp <= 0 || arm.broken;
const heldBy = ({ scene }: Stage, arm: Unit) => alive(scene.state, 0).find((unit) => conditionOf(unit, 'held')?.by === arm.id);
const letGo = ({ scene }: Stage, arm: Unit) => {
  for (const unit of scene.state.units) endConditions(scene, unit, ({ id, by }) => id === 'held' && by === arm.id);
};
const covers = (stage: Stage) => {
  const hatch = partOf(stage, 'hatch');
  return !isDown(hatch) && !heldBy(stage, hatch) && !hatch.tell;
};
const armsDown = (stage: Stage) => ['anchor', 'hatch'].filter((key) => isDown(partOf(stage, key))).length;

const rests = ({ sleeper: { phase } }: Stage) => HARROW.rests[phase];

export const harrowhull: SleeperRule = {
  rests,
  round: (stage) => {
    const back = regrow(stage, rests(stage), HARROW.regrows);
    return back.length ? `${back.map(({ name }) => `The ${name}`).join(' and ')} ${back.length > 1 ? 'come' : 'comes'} up out of the sand again.` : null;
  },
  plan: (stage, unit) => {
    if (unit.part !== 'hatch' || unit.tell) return null;
    const friend = heldBy(stage, unit);
    return friend ? { type: 'script', move: 'squeeze', target: friend.id } : null;
  },
  lands: (stage, unit, move, target) => {
    const { memo } = stage.sleeper;
    if (move === 'haulIn') memo.grip = HARROW.grip;
    if (move === 'squeeze' && (memo.grip = (memo.grip ?? 1) - 1) < 0) { letGo(stage, unit); return 'spent'; }
    const answered = move === 'everybodyUnder' ? armsDown(stage) === ARMS : move === 'anchorDrop' && Boolean(target?.guarding);
    return answered ? 'answered' : 'lands';
  },
  power: (stage, _unit, move) => (move === 'everybodyUnder' ? 1 - armsDown(stage) / (ARMS + 1) : 1),
  takes: (stage, _attacker, target) => (target === stage.lead && covers(stage) ? HARROW.covered : 1),
  broken: (stage, unit) => { letGo(stage, unit); bothDown(stage); },
  fallen: (stage, unit) => { letGo(stage, unit); bothDown(stage); },
  notice: (stage) => (covers(stage) ? 'The hatch covers the wreck. Break the Hatch Arm to get at it' : 'The wreck is uncovered. Now!'),
  marks: (stage) => (covers(stage) ? [{ icon: 'hand', unit: stage.lead.id, text: `Behind the hatch: takes ${Math.round((1 - HARROW.covered) * 100)}% less` }] : []),
};
function bothDown(stage: Stage) {
  if (armsDown(stage) === ARMS) tried(stage, 'bothDown');
}
