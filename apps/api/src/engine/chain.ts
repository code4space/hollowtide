import type { BattleState, Scene, Unit } from './types.js';
import { addMomentum } from './vitals.js';

// Each link before it makes a skill stronger, from the third on it cracks Guard
export const CHAIN = { each: 0.12, most: 3, cracksFrom: 2, momentum: 6 };

export const chainOn = ({ round }: BattleState, target: Unit) => (target.chain?.round === round ? target.chain : undefined);
// Links of teammates the attacker can build on
export function linksBefore(state: BattleState, attacker: Unit, target: Unit): number {
  const chain = chainOn(state, target);
  return chain && chain.side === attacker.side && chain.last !== attacker.id ? Math.min(CHAIN.most, chain.links) : 0;
}
export function addLink(scene: Scene, attacker: Unit, target: Unit) {
  const { state, events } = scene;
  const chain = chainOn(state, target);
  if (chain?.side === attacker.side && chain.last === attacker.id) return;
  const links = chain?.side === attacker.side ? chain.links + 1 : 1;
  target.chain = { round: state.round, side: attacker.side, links, last: attacker.id };
  if (links < 2) return;
  events.push({ t: 'chain', unit: target.id, links, by: attacker.id });
  if (links > CHAIN.cracksFrom) addMomentum(scene, attacker.side, CHAIN.momentum);
}
