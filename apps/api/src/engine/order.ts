import { leads, placeOf, speedOf, willAct } from './rules.js';
import { rulesOf, traitWorks } from './traits.js';
import type { BattleState, Scene, Side, Unit } from './types.js';

const BOSS_REST = 2;
const GROUP = { first: 0, last: 2 };

// Between equals, speed ties take turns
const tiesGoTo = ({ ai, round, tiesFrom = 0 }: BattleState): Side => (Boolean(ai[0]) === Boolean(ai[1]) ? ((round - 1 + tiesFrom) % 2) as Side : 0);

export function setOrder(state: BattleState, slowestFirst: boolean) {
  const direction = slowestFirst ? -1 : 1;
  const favoured = tiesGoTo(state);
  const groupOf = ({ place }: Unit) => (place ? GROUP[place] : 1);
  state.order = state.units.filter((u) => u.hp > 0).sort((a, b) =>
    groupOf(a) - groupOf(b) || direction * (speedOf(b) - speedOf(a)) || Number(b.side === favoured) - Number(a.side === favoured) || a.id.localeCompare(b.id)).map((u) => u.id);
  for (const unit of state.units) unit.place = null;
}

function move({ state, events }: Scene, unit: Unit, to: number, change: 'hurried' | 'delayed') {
  if (willAct(state, unit)) {
    state.order.splice(placeOf(state, unit), 1);
    state.order.splice(to, 0, unit.id);
  } else unit.place = change === 'hurried' ? 'first' : 'last';
  events.push({ t: 'order', unit: unit.id, change, order: [...state.order] });
}
export const canDelay = (state: BattleState, unit: Unit) => state.round - unit.delayedIn >= (leads(state, unit) ? BOSS_REST : 1);

export function hurry(scene: Scene, unit: Unit) {
  if (unit.hp > 0) move(scene, unit, scene.state.turn + 1, 'hurried');
}
export function delay(scene: Scene, unit: Unit) {
  const { state } = scene;
  if (unit.hp <= 0 || !canDelay(state, unit)) return;
  if (rulesOf(unit).steadfast) return traitWorks(scene, unit);
  unit.delayedIn = state.round;
  move(scene, unit, state.order.length, 'delayed');
}
