import type { VowId } from '@hollowtide/contracts';
import { VOW_COUNTS } from '../src/content/trials.js';
import { chooseCommand, optionsFor, type Option } from '../src/engine/ai.js';
import { rightAfter } from '../src/engine/battle.js';
import { activeUnit, conditionOf, skillDef, stockOf, unitOf } from '../src/engine/rules.js';
import type { BattleState, Unit } from '../src/engine/types.js';
import type { Policy } from './policies.js';

// Nobody knows how the dice will fall
const guess = (state: BattleState, action: Option['action']) => rightAfter({ ...state, rng: state.rng ^ 0x5bd1e995 }, action);

interface Look { before: BattleState; after: BattleState; unit: Unit }
const team = ({ units }: BattleState) => units.filter(({ side }) => side === 0);
const over = ({ after }: Look) => after.units.every(({ side, hp }) => side === 0 || hp <= 0);
const share = (state: BattleState) => team(state).reduce((sum, { hp }) => sum + hp, 0) / team(state).reduce((sum, { maxHp }) => sum + maxHp, 0);

// What a careful player would not do just now
const SPOILS: Record<VowId, (look: Look) => boolean> = {
  nobodyFalls: () => false,
  ownHands: (look) => over(look) && look.unit.id !== look.before.vow!.keeper && unitOf(look.before, look.before.vow!.keeper)!.hp > 0,
  everybodyWhole: (look) => over(look) && share(look.after) <= VOW_COUNTS.whole,
  swallowTheDark: (look) => over(look) && (look.after.vow!.count < VOW_COUNTS.swallowed),
  letItRise: (look) => over(look) && look.before.round < VOW_COUNTS.rounds,
  eyesOnIt: ({ before, after }) => before.units.some((foe) => foe.side === 1 && foe.hp > 0 && unitOf(after, foe.id)!.hp <= 0 && !conditionOf(foe, 'marked')),
};
// And what it would do a little sooner
const LIKES: Partial<Record<VowId, (state: BattleState, unit: Unit, option: Option) => number>> = {
  swallowTheDark: (state, unit, { action }) => {
    if (unit.id !== state.vow!.keeper || action.type !== 'skill') return 0;
    const effects = skillDef(unit, action.skillId)!.effects.map(({ kind }) => kind);
    const held = stockOf(unit, 'echoes');
    if (effects.includes('swallow')) return stockOf(unitOf(guess(state, action), unit.id)!, 'echoes') > held ? 0.25 : 0;
    return effects.includes('release') ? (held ? 0.12 * held : -0.5) : 0;
  },
  eyesOnIt: (state, unit, { action }) => {
    const looks = action.type === 'skill' && skillDef(unit, action.skillId)!.effects.some((effect) => effect.kind === 'condition' && effect.id === 'marked');
    const target = 'target' in action ? unitOf(state, action.target) : undefined;
    return looks && target && !conditionOf(target, 'marked') ? 0.15 : 0;
  },
};

// Vows that need time before the end
const NEEDS_TIME: Partial<Record<VowId, (state: BattleState) => boolean>> = {
  letItRise: ({ round }) => round < VOW_COUNTS.rounds, swallowTheDark: ({ vow }) => vow!.count < VOW_COUNTS.swallowed,
};
const SPARE = 0.6;
const foesLeft = ({ units }: BattleState) => { const foes = units.filter(({ side }) => side === 1); return foes.reduce((sum, { hp }) => sum + Math.max(0, hp), 0) / foes.reduce((sum, { maxHp }) => sum + maxHp, 0); };
function haste(state: BattleState, { action }: Option): number {
  if (!NEEDS_TIME[state.vow!.id]?.(state)) return 0;
  const left = foesLeft(guess(state, action));
  return left < SPARE ? 3 * (foesLeft(state) - left) : 0;
}

// Sensible, and remembers what was promised
export const mindful: Policy = (state) => {
  const unit = activeUnit(state)!;
  const { vow } = state;
  const word = chooseCommand(state, unit);
  if (word) return { type: 'command', commandId: word.id, target: word.target };
  const worth = (option: Option) => option.score + (LIKES[vow!.id]?.(state, unit, option) ?? 0) - haste(state, option);
  const ranked = optionsFor(state, unit, 'elite').sort((a, b) => worth(b) - worth(a));
  const careful = ranked.find(({ action }) => !SPOILS[vow!.id]({ before: state, after: guess(state, action), unit }));
  return (careful ?? ranked[0]!).action;
};
