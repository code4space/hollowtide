import { CLOCK } from '../../content/sleepers/horologgerhead.js';
import { getTwist } from '../../content/sleepers.js';
import { WEATHERS } from '../../content/weather.js';
import type { Unit } from '../types.js';
import { setWeather } from '../weather.js';
import { moveOf, tried } from './common.js';
import type { SleeperRule, Stage } from './kinds.js';

const thenKey = ({ id }: Unit) => `then:${id}`;
const backKey = ({ id }: Unit) => `back:${id}`;
const hasStopped = ({ sleeper: { memo } }: Stage) => Boolean(memo.stopped);
const counts = ({ sleeper: { phase } }: Stage) => phase === 3;
const roundsOf = ({ sleeper: { phase } }: Stage) => CLOCK.rounds[phase === 1 ? 1 : 2];
// Rounds left, this one included
const leftOf = (stage: Stage) => stage.sleeper.memo.left ?? roundsOf(stage);
// Its hand is up, and it holds nothing in front of itself
const isStriking = (stage: Stage) => (counts(stage) ? stage.lead.tell?.move === 'twelfthStroke' : !hasStopped(stage) && leftOf(stage) === 1);
const strokesOf = ({ sleeper: { memo } }: Stage) => memo.strokes ?? 0;

// Remembers how everybody is right now
function setClock(stage: Stage) {
  const { memo } = stage.sleeper;
  Object.assign(memo, { left: roundsOf(stage), stopped: 0 });
  for (const unit of stage.scene.state.units) memo[thenKey(unit)] = unit.hp;
}
function turnBack(stage: Stage) {
  const { scene, sleeper: { memo } } = stage;
  // Whoever had fallen back then may stay if they are up now, and nobody is brought back twice
  const units = scene.state.units.filter((unit) => memo[thenKey(unit)]! > 0 && unit.hp !== memo[thenKey(unit)] && !(unit.hp <= 0 && memo[backKey(unit)]));
  tried(stage, 'turnedBack');
  if (units.some((unit) => unit.side === 0 && unit.hp <= 0)) tried(stage, 'broughtBack');
  memo.given = (memo.given ?? 0) + Math.max(0, memo[thenKey(stage.lead)]! - stage.lead.hp);
  for (const unit of units) {
    if (unit.hp <= 0) memo[backKey(unit)] = 1;
    if (unit.hp <= 0) Object.assign(unit, { fainted: false, broken: false, status: null, guard: unit.maxGuard, place: null, hurtBy: null });
    unit.hp = memo[thenKey(unit)]!;
  }
  scene.events.push({ t: 'rewind', units: units.map(({ id, hp }) => ({ unit: id, hp })) });
}
// A sky that never moves stays, even here
const skyOf = ({ sleeper }: Stage, round: number) => (getTwist(sleeper.twist)?.weather ? null : CLOCK.skies[round % CLOCK.skies.length]!);
const WORDS = ['no', 'one', 'two', 'three', 'four'];

export const horologgerhead: SleeperRule = {
  round: (stage) => {
    const { scene: { state }, sleeper: { memo, phase }, lead } = stage;
    const sky = skyOf(stage, state.round);
    if (phase === 2 && sky) setWeather(stage.scene, sky);
    if (counts(stage)) return null;
    if (memo.left === undefined) { setClock(stage); return null; }
    if (hasStopped(stage)) {
      if (lead.broken) return null;
      setClock(stage);
      return 'It winds itself up again. The clock is set.';
    }
    memo.left = leftOf(stage) - 1;
    if (memo.left > 0) return null;
    turnBack(stage);
    memo.left = roundsOf(stage);
    return `It strikes. Everybody is where they were ${WORDS[roundsOf(stage)]} rounds ago.`;
  },
  phase: (stage) => {
    stage.sleeper.memo.strokes = 0;
    setClock(stage);
    if (counts(stage) && skyOf(stage, 0)) setWeather(stage.scene, null);
  },
  plan: (stage, unit) => (counts(stage) && !unit.tell && strokesOf(stage) >= CLOCK.warns ? { type: 'script', move: 'twelfthStroke', target: null, winds: true } : null),
  acted: (stage, unit, action) => {
    if (!counts(stage)) return;
    if (unit.side === 0) stage.sleeper.memo.strokes = Math.min(CLOCK.strokes, strokesOf(stage) + 1);
    else if (action.type === 'script' && action.move === 'twelfthStroke' && !action.winds) stage.sleeper.memo.strokes = 0;
  },
  broken: (stage, unit) => {
    if (unit !== stage.lead) return;
    Object.assign(stage.sleeper.memo, { strokes: 0, stopped: 1 });
    return { move: 'turnBack', text: counts(stage) ? 'The hands spin back to the beginning!' : 'The clock stops. What is done stays done!' };
  },
  chips: (stage) => (isStriking(stage) ? CLOCK.opens : 0),
  omen: (stage) => {
    if (counts(stage) || stage.lead.broken || !isStriking(stage)) return null;
    const { lead } = stage;
    const { answer, skill: { name, description } } = moveOf(stage, 'turnBack');
    return {
      name, text: description, roundsLeft: 1, target: null, answer,
      progress: { value: lead.maxGuard - lead.guard, max: lead.maxGuard, label: 'Guard broken off' },
    };
  },
  notice: (stage) => {
    const { scene: { state }, sleeper: { phase }, lead } = stage;
    if (counts(stage)) return isStriking(stage) ? 'Its hand is up. Every hit takes 1 more Guard off' : `${strokesOf(stage)} of ${CLOCK.strokes} strokes. Every move is one`;
    if (hasStopped(stage) || lead.broken) return 'The clock has stopped. Whatever you do now stays done';
    const left = isStriking(stage) ? 'It strikes after this round. Every hit takes 1 more Guard off' : `It strikes in ${WORDS[leftOf(stage)]} rounds`;
    const next = phase === 2 ? skyOf(stage, state.round + 1) : null;
    return next ? `${left}. Next sky: ${WEATHERS[next].name}` : left;
  },
  lesson: ({ sleeper: { memo, done }, lead }) => ((memo.given ?? 0) < lead.maxHp * CLOCK.toldFrom ? null : {
    move: 'turnBack', text: `It gave itself back ${memo.given!.toLocaleString('en')} health in ${done.turnedBack} strike${done.turnedBack === 1 ? '' : 's'}. Break its Guard in the round before it strikes, and the clock stops.`,
  }),
  gauge: (stage) => (counts(stage) ? { value: strokesOf(stage), max: CLOCK.strokes, label: 'Strokes' }
    : hasStopped(stage) ? null : { value: roundsOf(stage) - leftOf(stage), max: roundsOf(stage), label: 'Until it turns back' }),
  progress: ({ lead }) => ({ value: lead.maxGuard - lead.guard, max: lead.maxGuard, label: 'Guard broken off' }),
  ghost: (stage) => (counts(stage) || hasStopped(stage) || stage.sleeper.memo.left === undefined ? null : stage.sleeper.memo[thenKey(stage.lead)]!),
};
