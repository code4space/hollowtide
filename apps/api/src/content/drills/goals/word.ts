import type { BattleAction, CommandId } from '@hollowtide/contracts';
import { COMMANDS } from '../../captain.js';
import type { Field, Goal, Plan } from '../types.js';
import { came } from '../types.js';
import { mostOf, nameOf, ours, sum, type Hinted } from './shared.js';

// Less health than this is not worth a word
const WORTH = 15;
// Whoever would fall comes before any number
const FIRST = 10_000;

interface Word { id: CommandId; target: string; worth: number; gives: string; rescues: boolean }
const doomed = (field: Field) => ours(field).filter(({ id, hp }) => field.threat(id) >= hp).length;
// What a command changes right now, counted in health
function weigh(field: Field, id: CommandId, target: string): Word | null {
  const after = field.after({ type: 'command', commandId: id, target });
  if (!after) return null;
  const rescues = doomed(after) < doomed(field);
  const word = (worth: number, gives: string): Word => ({ id, target, worth, gives: `${gives}${rescues ? ', enough to stay up' : ''}`, rescues });
  if (id === 'mend') {
    const healed = after.unit(target).hp - field.unit(target).hp;
    return word(healed, `${healed} health back for ${nameOf(field, target)}`);
  }
  if (id === 'brace') {
    const kept = sum(ours(field).map((unit) => field.threat(unit.id) - after.threat(unit.id)));
    return word(kept, `${kept} less damage from what is announced`);
  }
  const harder = (after.blows()[0]?.damage ?? 0) - (field.blows()[0]?.damage ?? 0);
  return word(harder, `${harder} more damage from the best hit of ${field.actor().name}`);
}
const targetsOf = (field: Field, id: CommandId) => (COMMANDS[id].target === 'ally' ? ours(field).map((unit) => unit.id) : [field.actor().id]);
const isWorthIt = ({ worth, rescues }: Word) => rescues || worth >= WORTH;
const best = (field: Field, words: CommandId[]) =>
  mostOf(words.flatMap((id) => targetsOf(field, id).flatMap((target) => weigh(field, id, target) ?? [])).filter(isWorthIt), ({ worth, rescues }) => (rescues ? FIRST : 0) + worth);
const spoken = (field: Field, action: BattleAction) => (action.type === 'command' ? weigh(field, action.commandId, action.target ?? field.actor().id) : null);

interface Speech extends Hinted { words: CommandId[]; then: Record<string, Plan> }
export const oneGoodWord = ({ words, ...rest }: Speech): Goal => ({
  ...rest, task: 'Give one command that changes something',
  met: {
    when: ({ before, action }) => { const word = spoken(before, action); return word !== null && isWorthIt(word); },
    says: ({ before, action }) => came('Well said', `That is ${spoken(before, action)!.gives}. And the turn is still there: use it.`),
  },
  way: (field) => {
    const word = best(field, words);
    return word && {
      task: `Give the command ${COMMANDS[word.id].name}`, does: word.id, ...(COMMANDS[word.id].target === 'ally' && { to: [word.target] }),
      refusal: `Speak first, it costs no turn. ${COMMANDS[word.id].name} would do the most now.`,
    };
  },
  missed: ({ before, action }) => {
    const { id, gives } = best(before, words)!;
    return action.type === 'command'
      ? came('Heard, but too early', `Little came of ${COMMANDS[action.commandId].name} just now. ${COMMANDS[id].name} would have meant ${gives}.`)
      : came('Not a word', `${COMMANDS[id].name} would have meant ${gives}, and it costs no turn.`);
  },
});
