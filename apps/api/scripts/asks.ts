import type { BattleAction, BattleView, UnitView } from '@hollowtide/contracts';

type Aim = 'enemy' | 'ally' | 'none';
const aimOf = ({ captain }: BattleView, actor: UnitView, card: string): Aim => {
  if (card === 'attack') return 'enemy';
  const target = card === 'ultimate' ? actor.ultimate?.target : (actor.skills.find(({ id }) => id === card) ?? captain?.commands.find(({ id }) => id === card))?.target;
  return target === 'enemy' || target === 'ally' ? target : 'none';
};
function moveOf({ captain }: BattleView, card: string, target: string): BattleAction {
  if (card === 'defend') return { type: 'defend' };
  if (card === 'attack' || card === 'ultimate') return { type: card, target };
  const command = captain?.commands.find(({ id }) => id === card);
  return command ? { type: 'command', commandId: command.id, target } : { type: 'skill', skillId: card, target };
}

// What a drill lights up, read from the page alone
export function litMoves(battle: BattleView): BattleAction[] {
  const actor = battle.units.find(({ id }) => id === battle.activeUnit);
  if (!actor || !battle.drill?.asks) return [];
  const { cards, targets } = battle.drill.asks;
  return cards.flatMap((card) => {
    const aim = aimOf(battle, actor, card);
    if (aim === 'none') return [moveOf(battle, card, actor.id)];
    const side = battle.units.filter((unit) => unit.hp > 0 && unit.side === (aim === 'enemy' ? 1 : 0)).map(({ id }) => id);
    const lit = side.filter((id) => targets.includes(id));
    return (lit.length ? lit : side).map((target) => moveOf(battle, card, target));
  });
}
