import type { BattleAction } from '@hollowtide/contracts';
import { LULLABY } from '../../content/sleepers/axolullaby.js';
import { skillDef, unitOf } from '../rules.js';
import type { Unit } from '../types.js';
import { arrive, partOf, strongestOf, tried } from './common.js';
import { announce } from './index.js';
import type { SleeperRule, Stage } from './kinds.js';

const NAMES: Record<Exclude<BattleAction['type'], 'command'>, string> = { attack: 'Attack', defend: 'Guard', skill: 'a skill', ultimate: 'an ultimate' };
type Kind = keyof typeof NAMES;
const lampsOf = ({ sleeper: { memo } }: Stage) => memo.lamps ?? LULLABY.lit;
const enough = ({ sleeper: { phase } }: Stage) => LULLABY.lamps[phase];
const tuneOf = ({ sleeper: { kept } }: Stage) => (kept.tune ? kept.tune.split(' ') as Kind[] : []);
const lampWord = (stage: Stage) => `${lampsOf(stage)} of ${enough(stage)} pairs of lamps are lit`;

// Always one pair short of the next song
const afresh = (stage: Stage) => Math.min(LULLABY.lit, enough(stage) - 1);

function setLamps(stage: Stage, lamps: number, text: string) {
  stage.sleeper.memo.lamps = Math.max(0, Math.min(enough(stage), lamps));
  announce(stage, `${text} ${lampWord(stage)}.`);
}
// What it has heard last, and from whom
function heardOf({ scene, sleeper: { kept } }: Stage) {
  const [by, id] = (kept.heard ?? '').split(' ');
  const unit = unitOf(scene.state, by);
  return unit && id ? skillDef(unit, id) ?? null : null;
}
// The dream wears whoever has hurt it most
function dress(stage: Stage) {
  const dream = partOf(stage, 'dream');
  const model = strongestOf(stage);
  if (!model || dream.name === dreamOf(model)) return;
  Object.assign(dream, { name: dreamOf(model), speciesId: model.speciesId, elements: model.elements, role: model.role, look: model.look });
  if (dream.hp > 0) arrive(stage.scene, dream);
}
const dreamOf = ({ name }: Unit) => `Dream of ${name}`;

export const axolullaby: SleeperRule = {
  phase: (stage) => {
    dress(stage);
    stage.sleeper.memo.lamps = Math.min(lampsOf(stage), enough(stage) - 1);
  },
  plan: (stage, unit) => (unit === stage.lead && !unit.tell && lampsOf(stage) >= enough(stage) ? { type: 'script', move: 'goodNight', target: null, winds: true } : null),
  lands: (stage, _unit, move) => {
    if (move === 'goodNight') Object.assign(stage.sleeper.memo, { lamps: 0 });
    return 'lands';
  },
  plays: (stage, unit, move, target) => {
    const heard = move === 'sayItBack' ? heardOf(stage) : null;
    if (!heard) return null;
    return { skill: heard, target: heard.target === 'enemy' && target ? target : heard.target === 'ally' ? stage.lead : unit };
  },
  power: (stage, _unit, move) => (move === 'sayItBack' && heardOf(stage) ? LULLABY.repeats : 1),
  acted: (stage, unit, action) => {
    if (unit.side === 1 || action.type === 'script' || action.type === 'flee') return;
    const { kept } = stage.sleeper;
    if (action.type === 'skill') kept.heard = `${unit.id} ${action.skillId}`;
    const kind = action.type;
    const isRepeated = kept.last === kind;
    kept.last = kind;
    if (isRepeated) {
      kept.tune = kind;
      if (lampsOf(stage) < enough(stage)) setLamps(stage, lampsOf(stage) + 1, 'That was the same again.');
      return;
    }
    const tune = tuneOf(stage);
    const next = tune.includes(kind) ? [tune.at(-1)!, kind] : [...tune, kind];
    if (next.length < LULLABY.kinds) { kept.tune = next.join(' '); return; }
    kept.tune = '';
    if (stage.lead.tell || (!lampsOf(stage) && !stage.lead.broken)) {
      stage.sleeper.memo.lamps = afresh(stage);
      return { move: 'goodNight' };
    }
    if (lampsOf(stage)) {
      tried(stage, 'lampOut');
      setLamps(stage, lampsOf(stage) - 1, 'Three different things in a row.');
    }
  },
  notice: (stage) => {
    const { last } = stage.sleeper.kept;
    if (!last) return `${lampWord(stage)}. Do not repeat yourself`;
    const tune = tuneOf(stage);
    if (tune.length > 1) return `${NAMES[tune[0]!]}, then ${NAMES[tune[1]!]}. A third kind ${lampsOf(stage) && !stage.lead.tell ? 'puts a pair of lamps out' : 'makes it lose the tune'}`.replace(/^a/, 'A');
    return `The last move was ${NAMES[last as Kind]}. The same again lights two lamps`;
  },
  gauge: (stage) => ({ value: lampsOf(stage), max: enough(stage), label: 'Pairs lit' }),
  progress: (stage) => ({ value: tuneOf(stage).length, max: LULLABY.kinds, label: 'Different moves in a row' }),
  marks: (stage) => {
    const dream = partOf(stage, 'dream');
    const heard = heardOf(stage);
    return [
      { icon: 'lamp', unit: stage.lead.id, text: lampWord(stage) },
      ...(dream.hp > 0 ? [{ icon: 'bubble' as const, unit: dream.id, text: heard ? `Will say back: ${heard.name}` : 'Has not heard a skill yet' }] : []),
    ];
  },
};
