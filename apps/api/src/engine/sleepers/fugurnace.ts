import { FURNACE } from '../../content/sleepers/fugurnace.js';
import { applyCondition, endConditions } from '../ailments.js';
import { hurry } from '../order.js';
import { alive, conditionOf } from '../rules.js';
import type { Unit } from '../types.js';
import { loseHealth } from '../vitals.js';
import { partOf, raise, tried } from './common.js';
import type { SleeperRule, Stage } from './kinds.js';

const isInhaling = ({ lead }: Stage) => !lead.broken && lead.tell?.move === 'glassStorm';
const needed = ({ lead }: Stage) => Math.round(lead.maxHp * FURNACE.burst);
const bubbleOf = (stage: Stage) => partOf(stage, 'bubble');
const insideOf = (stage: Stage) => alive(stage.scene.state, 0).find((unit) => conditionOf(unit, 'held')?.by === bubbleOf(stage).id);
const letOut = ({ scene }: Stage, friend: Unit) => endConditions(scene, friend, ({ id }) => id === 'held');

export const fugurnace: SleeperRule = {
  round: (stage) => {
    // Nobody is left in there
    if (bubbleOf(stage).hp > 0 && !insideOf(stage)) bubbleOf(stage).hp = 0;
    return null;
  },
  phase: (stage) => {
    const friend = insideOf(stage);
    if (friend) letOut(stage, friend);
    bubbleOf(stage).hp = 0;
  },
  plan: (stage, unit) => {
    if (unit.tell) return null;
    if (unit.part === 'bubble') return { type: 'script', move: 'coolOff', target: insideOf(stage)?.id ?? null, winds: true };
    const isDue = stage.def.cycles.lead![stage.sleeper.phase - 1]![(unit.beat ?? 0) % stage.def.cycles.lead![stage.sleeper.phase - 1]!.length] === 'blowBubble';
    // One bubble at a time, and never round the last of you
    const isIdle = isDue && (bubbleOf(stage).hp > 0 || alive(stage.scene.state, 0).length < 2);
    return isIdle ? { type: 'script', move: 'flare', target: null } : null;
  },
  lands: (stage, _unit, move, target) => {
    if (move !== 'blowBubble' || !target) return 'lands';
    const bubble = bubbleOf(stage);
    raise(stage.scene, bubble, 1);
    applyCondition(stage.scene, target, { id: 'held', turns: 0 }, bubble);
    return 'spent';
  },
  acted: (stage, bubble, action) => {
    if (action.type !== 'script' || action.winds || action.move !== 'coolOff') return;
    const friend = insideOf(stage);
    if (friend) letOut(stage, friend);
    bubble.hp = 0;
  },
  takes: (stage, _attacker, target) => (target !== stage.lead || target.broken ? 1 : isInhaling(stage) ? FURNACE.wide : FURNACE.shut),
  hurt: (stage, unit) => (unit === stage.lead && isInhaling(stage) && unit.tell!.taken >= needed(stage) ? { move: 'glassStorm' } : undefined),
  broken: (_stage, unit) => { if (unit.part === 'bubble') unit.hp = 0; },
  fallen: (stage) => {
    const friend = insideOf(stage);
    if (!friend) return;
    const { scene, lead } = stage;
    letOut(stage, friend);
    hurry(scene, friend);
    tried(stage, 'freed');
    if (lead.hp > 0) loseHealth(scene, lead, lead.maxHp * FURNACE.splinters, { source: 'boss', by: friend, piercing: true });
  },
  notice: (stage) => {
    if (isInhaling(stage)) return 'It is stretched thin. Everything you have, now!';
    const friend = bubbleOf(stage).hp > 0 && insideOf(stage);
    if (friend) return `${friend.name} is in the bubble. Break the glass`;
    return stage.lead.broken ? 'It has no breath left. Now!' : 'Its glass is shut. Save your best for when it breathes in';
  },
  gauge: (stage) => (isInhaling(stage) ? { value: Math.min(needed(stage), Math.round(stage.lead.tell!.taken)), max: needed(stage), label: 'Until it bursts' } : null),
  progress: (stage, unit) => (unit === stage.lead ? { value: Math.min(needed(stage), Math.round(unit.tell!.taken)), max: needed(stage), label: 'Damage in this breath' } : null),
  marks: (stage) => {
    const friend = insideOf(stage);
    return friend ? [{ icon: 'bubble', unit: friend.id, text: 'Under glass until the bubble breaks' }] : [];
  },
};
