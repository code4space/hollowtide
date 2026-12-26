import { TEMPEST } from '../../content/sleepers/tempesteel.js';
import { inflict } from '../ailments.js';
import { pick } from '../rng.js';
import { amountOf, placeOf } from '../rules.js';
import type { Unit } from '../types.js';
import { loseHealth, restoreGuard, stand } from '../vitals.js';
import { moveOf, tried } from './common.js';
import { announce, countToll } from './index.js';
import type { SleeperRule, Stage } from './kinds.js';

const WORDS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
const KEYS = ['bolt', 'fork'] as const;
const NOWHERE = -1;
// Places count from 0, as in the order
const boltsOf = ({ sleeper: { memo } }: Stage) => KEYS.map((key) => memo[key] ?? NOWHERE).filter((place) => place !== NOWHERE).sort((a, b) => a - b);
const setBolts = ({ sleeper: { memo } }: Stage, places: number[]) => { for (const [i, key] of KEYS.entries()) memo[key] = places[i] ?? NOWHERE; };
const turnsOf = (places: number[]) => `${places.map((place) => WORDS[place]).join(' and the ')} turn${places.length > 1 ? 's' : ''}`;
const isAloft = ({ sleeper, lead }: Stage) => sleeper.phase > 1 && !lead.broken;

// Never on the first turn, so that there is always something to do about it
function placesFor(stage: Stage): number[] {
  const { state } = stage.scene;
  const own = placeOf(state, stage.lead);
  const places = state.order.map((_, i) => i).filter((i) => i > 0 && i !== own);
  const before = places.filter((place) => place < own);
  const open = before.length ? before : places;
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

export const tempesteel: SleeperRule = {
  ordered: (stage) => {
    const { memo } = stage.sleeper;
    if (memo.rest) {
      memo.rest -= 1;
      setBolts(stage, []);
      return 'The clouds are empty for a moment.';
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
  takes: (stage) => (isAloft(stage) ? TEMPEST.aloft : 1),
  notice: (stage) => {
    const bolts = boltsOf(stage);
    if (stage.lead.broken) return 'It is down. Now!';
    const { state } = stage.scene;
    if (!bolts.length) return isAloft(stage) ? 'It is up in the clouds, and no lightning to bring it down yet' : 'No lightning this round. Hit it while you can';
    const steps = placeOf(state, stage.lead) - bolts.at(-1)!;
    return steps > 0 ? `Lightning over the ${turnsOf(bolts)}. ${steps} Guard${steps > 1 ? 's' : ''} from here would lead it to Tempesteel` : `Lightning over the ${turnsOf(bolts)}`;
  },
  marks: (stage) => boltsOf(stage).map((place) => ({ icon: 'bolt', place, text: 'Lightning strikes whoever has this turn' })),
};
