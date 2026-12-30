import type { SummonId, SummonView } from '@hollowtide/contracts';
import { retold, strengthened } from '../content/strength.js';
import { SUMMONS } from '../content/summons.js';
import { runEffects } from './effects/index.js';
import { unitOf } from './rules.js';
import type { Scene, Side, Summon, Unit } from './types.js';

export function summonView({ id, kind, side, by, rounds, boost }: Summon, viewer: Side = 0): SummonView {
  const { name, description, effects } = SUMMONS[kind];
  return { id, kind, name, description: retold(description, effects, strengthened(effects, boost)), side: side === viewer ? 0 : 1, owner: by, rounds };
}
const tell = ({ events }: Scene, how: 'comes' | 'acts' | 'leaves', summon: Summon) => events.push({ t: 'summon', how, summon: summonView(summon) });

// One of each kind for each caller, called again it stays longer
export function summon(scene: Scene, caller: Unit, kind: SummonId, rounds: number, boost: number) {
  const { state } = scene;
  const id = `${caller.id}:${kind}`;
  const called: Summon = { id, kind, side: caller.side, by: caller.id, rounds, boost };
  state.summons = [...(state.summons ?? []).filter((other) => other.id !== id), called];
  tell(scene, 'comes', called);
}
export function dismiss(scene: Scene, leaves: (summon: Summon) => boolean) {
  const { state } = scene;
  const [gone, staying] = [(state.summons ?? []).filter(leaves), (state.summons ?? []).filter((each) => !leaves(each))];
  if (!gone.length) return;
  state.summons = staying;
  for (const each of gone) tell(scene, 'leaves', each);
}
export function summonsAct(scene: Scene) {
  const { state } = scene;
  for (const each of [...(state.summons ?? [])]) {
    const caller = unitOf(state, each.by);
    if (!caller || caller.hp <= 0) continue;
    const { name, element, effects } = SUMMONS[each.kind];
    each.rounds -= 1;
    tell(scene, 'acts', each);
    runEffects({ scene, user: caller, target: caller, element, boost: each.boost, name, dodged: false, skilled: false, source: 'summon' }, effects);
  }
  dismiss(scene, ({ rounds }) => rounds <= 0);
}
