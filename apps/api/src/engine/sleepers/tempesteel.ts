import { TEMPEST } from '../../content/sleepers/tempesteel.js';
import { inflict } from '../ailments.js';
import { pick } from '../rng.js';
import { amountOf, placeOf } from '../rules.js';
import type { Unit } from '../types.js';
import { loseHealth, restoreGuard, stand } from '../vitals.js';
import { aimAt, dueOf, moveOf, tried } from './common.js';
import { announce, countToll, scriptIntent } from './index.js';
import type { SleeperRule, Stage } from './kinds.js';

const WORDS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
const KEYS = ['bolt', 'fork'] as const;
const NOWHERE = -1;
// Places count from 0, as in the order
const boltsOf = ({ sleeper: { memo } }: Stage) => KEYS.map((key) => memo[key] ?? NOWHERE).filter((place) => place !== NOWHERE).sort((a, b) => a - b);
const setBolts = ({ sleeper: { memo } }: Stage, places: number[]) => { for (const [i, key] of KEYS.entries()) memo[key] = places[i] ?? NOWHERE; };
const turnsOf = (places: number[]) => `${places.map((place) => WORDS[place]).join(' and the ')} turn${places.length > 1 ? 's' : ''}`;
const isCalm = ({ sleeper: { memo } }: Stage) => Boolean(memo.calm);
const isAloft = ({ sleeper, lead }: Stage) => sleeper.phase > 1 && !lead.broken;

// Never on the first turn, so that there is always something to do about it
function placesFor(stage: Stage): number[] {
  const { state } = stage.scene;
  const open = state.order.map((_, i) => i).filter((i) => i > 0 && i < placeOf(state, stage.lead));
  const chosen: number[] = [];
  while (chosen.length < Math.min(TEMPEST.bolts[stage.sleeper.phase], open.length)) chosen.push(pick(state, open.filter((place) => !chosen.includes(place))));
  return chosen.sort((a, b) => a - b);
}
function strikeDown(stage: Stage, unit: Unit) {
  const { scene, lead } = stage;
  const { skill } = moveOf(stage, 'lightning');
  const from = scene.events.length;
  scene.events.push({ t: 'move', unit: lead.id, id: skill.id, name: skill.name, target: unit.id, style: skill.style, element: skill.element });
  tried(stage, 'struck');
  loseHealth(scene, unit, unit.maxHp * TEMPEST.bolt * (1 - amountOf(unit, 'braced')) * (1 - amountOf(unit, 'guarded')), { source: 'boss', by: lead });
  if (unit.hp > 0) inflict(scene, unit, 'shock', lead);
  countToll(stage, skill.id, from);
}

// The storm goes ahead of it, so lightning can always be led on
const comesLast = ({ lead }: Stage) => { lead.place = 'last'; };

export const tempesteel: SleeperRule = {
  round: (stage) => {
    const { memo } = stage.sleeper;
    comesLast(stage);
    memo.calm = memo.rest ? 1 : 0;
    if (memo.rest) memo.rest -= 1;
    return null;
  },
  ordered: (stage) => {
    comesLast(stage);
    if (isCalm(stage)) {
      const { scene: { state }, sleeper: { memo }, lead } = stage;
      setBolts(stage, []);
      // Down now, but it will be up for its turn
      if (memo.down && lead.status?.kind !== 'sleep') lead.intent = scriptIntent(state, lead);
      return lead.broken ? 'It lies on the ground. At the end of the round it gets up, and it is angry.' : 'The clouds are empty, and it comes for you itself. That will hurt more.';
    }
    const places = placesFor(stage);
    setBolts(stage, places);
    return places.length ? `Lightning gathers over the ${turnsOf(places)}.` : null;
  },
  phase: (stage) => setBolts(stage, []),
  turn: (stage, unit) => {
    const { scene: { state, events }, sleeper: { memo }, lead } = stage;
    // Brought down last round, it is up again and may act
    if (unit === lead && memo.down) {
      memo.down = 0;
      if (unit.broken) { stand(stage.scene, unit); restoreGuard(stage.scene, unit, unit.maxGuard); }
    }
    const bolts = boltsOf(stage);
    if (!bolts.includes(state.turn)) return;
    setBolts(stage, bolts.filter((place) => place !== state.turn));
    if (unit !== lead) return strikeDown(stage, unit);
    if (unit.broken) return;
    const { skill } = moveOf(stage, 'lightning');
    events.push({ t: 'move', unit: lead.id, id: skill.id, name: skill.name, target: lead.id, style: skill.style, element: skill.element });
    setBolts(stage, []);
    Object.assign(memo, { rest: TEMPEST.rest, down: 1 });
    return { move: 'lightning', text: 'Its own lightning finds it, and it comes down with a noise like a dropped piano!' };
  },
  acted: (stage, unit, action) => {
    const bolts = boltsOf(stage);
    if (unit.side === 1 || action.type !== 'defend' || !bolts.length) return;
    const { turn, order } = stage.scene.state;
    const moved = bolts.map((place) => (place > turn ? place + 1 : place)).filter((place) => place < order.length);
    setBolts(stage, moved);
    tried(stage, 'led');
    announce(stage, moved.length ? `The lightning moves on, to the ${turnsOf(moved)}.` : 'The lightning goes out over the open sea.');
  },
  // Only lightning undoes the whole sky, so it waits for some
  plan: (stage, unit) => (isCalm(stage) && !unit.tell && dueOf(stage, unit) === 'wholeSky'
    ? { type: 'script', move: 'tailSnap', target: aimAt(stage, unit, moveOf(stage, 'tailSnap'))?.id ?? null } : null),
  power: (stage, _unit, move) => (isCalm(stage) && move !== 'wholeSky' ? TEMPEST.fury : 1),
  takes: (stage) => (isAloft(stage) ? TEMPEST.aloft : 1),
  notice: (stage) => {
    const bolts = boltsOf(stage);
    if (stage.lead.broken) return stage.sleeper.memo.down ? 'It is down. Now! It gets up on its own turn, and hits much harder' : 'It is down. Now!';
    const { state } = stage.scene;
    if (isCalm(stage)) return 'No lightning for now. It hits much harder itself, so hold on';
    if (!bolts.length) return isAloft(stage) ? 'It is up in the clouds, and no lightning to bring it down yet' : 'No lightning this round. Hit it while you can';
    const steps = placeOf(state, stage.lead) - bolts.at(-1)!;
    return steps > 0 ? `Lightning over the ${turnsOf(bolts)}. ${steps} Guard${steps > 1 ? 's' : ''} from here would lead it to Tempesteel` : `Lightning over the ${turnsOf(bolts)}`;
  },
  marks: (stage) => boltsOf(stage).map((place) => ({ icon: 'bolt', place, text: 'Lightning strikes whoever has this turn' })),
};
