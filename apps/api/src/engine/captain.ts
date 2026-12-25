import type { CaptainView, CommandId, CommandView } from '@hollowtide/contracts';
import { COMMANDS, RESOLVE, type CommandDef } from '../content/captain.js';
import { explain } from '../content/facts.js';
import { runEffects } from './effects/index.js';
import { alive, elementOf, foesOf } from './rules.js';
import { IllegalAction, type BattleState, type Captain, type Scene, type Side, type Unit } from './types.js';

const SIDES: Side[] = [0, 1];
export const newCaptain = (commands: CommandId[], extra = 0): Captain => ({ resolve: Math.min(RESOLVE.most, RESOLVE.start + extra), commands: commands.map((id) => ({ id, readyIn: 0 })), spokeIn: 0, spent: [] });
export const captainOf = ({ captains }: BattleState, side: Side): Captain | null => captains?.[side] ?? null;

export function addResolve({ state, events }: Scene, side: Side, amount: number) {
  const captain = captainOf(state, side);
  if (!captain) return;
  const value = Math.max(0, Math.min(RESOLVE.most, captain.resolve + amount));
  if (value === captain.resolve) return;
  captain.resolve = value;
  events.push({ t: 'resolve', side, value });
}
export function gatherResolve(scene: Scene) {
  if (scene.state.round > 1) for (const side of SIDES) addResolve(scene, side, RESOLVE.perRound);
}

const fallen = (state: BattleState, side: Side) => state.units.filter((unit) => unit.side === side && unit.fainted);
// Whoever a command may be aimed at
export function heardBy(state: BattleState, unit: Unit, { target }: CommandDef): Unit[] {
  switch (target) {
    case 'ally': return alive(state, unit.side);
    case 'fallen': return fallen(state, unit.side);
    case 'enemy': {
      const foes = foesOf(state, unit);
      const seen = foes.filter(({ hidden }) => !hidden);
      return seen.length ? seen : foes;
    }
    default: return [unit];
  }
}
export function blockedBy(state: BattleState, side: Side, id: CommandId): string | null {
  const captain = captainOf(state, side);
  const slot = captain?.commands.find((command) => command.id === id);
  if (!captain || !slot) return 'You do not have that command with you';
  const { cost, target } = COMMANDS[id];
  if (captain.spent.includes(id)) return 'Only once per battle';
  if (captain.spokeIn === state.round) return 'One command each round';
  if (slot.readyIn > state.round) return `Ready again in ${slot.readyIn - state.round} ${slot.readyIn - state.round === 1 ? 'round' : 'rounds'}`;
  if (captain.resolve < cost) return `Needs ${cost} Resolve`;
  return target === 'fallen' && !fallen(state, side).length ? 'Nobody has fallen' : null;
}

export function giveCommand(scene: Scene, unit: Unit, id: CommandId, targetId?: string) {
  const { state, events } = scene;
  const blocked = blockedBy(state, unit.side, id);
  if (blocked) throw new IllegalAction(blocked);
  const def = COMMANDS[id];
  const open = heardBy(state, unit, def);
  const target = open.length === 1 && !targetId ? open[0] : def.target === 'team' || def.target === 'self' ? unit : open.find((one) => one.id === targetId);
  if (!target) throw new IllegalAction('Pick who the command is for');
  const captain = captainOf(state, unit.side)!;
  captain.spokeIn = state.round;
  captain.commands.find((command) => command.id === id)!.readyIn = state.round + def.rest;
  if (def.once) captain.spent.push(id);
  events.push({ t: 'command', side: unit.side, id, name: def.name, unit: unit.id, target: target === unit && def.target !== 'ally' ? null : target.id });
  addResolve(scene, unit.side, -def.cost);
  runEffects({ scene, user: unit, target, element: elementOf(unit), boost: 1, name: def.name, dodged: false, skilled: false, source: 'command' }, def.effects);
}

export function captainView(state: BattleState, side: Side): CaptainView | null {
  const captain = captainOf(state, side);
  if (!captain) return null;
  const view = ({ id, readyIn }: Captain['commands'][number]): CommandView => {
    const { name, description, cost, rest, once = false, target, effects } = COMMANDS[id];
    return { id, name, description, cost, rest, once, target, facts: explain(effects), restLeft: Math.max(0, readyIn - state.round), blocked: blockedBy(state, side, id) };
  };
  return { resolve: captain.resolve, most: RESOLVE.most, commands: captain.commands.map(view), spoken: captain.spokeIn === state.round };
}
