import type { Blow, Field, Goal } from '../types.js';
import { came } from '../types.js';
import { doing, isSkill, nameOf, ours, sideBySide, type Hinted } from './shared.js';

const chainOn = ({ state }: Field, id: string) => {
  const chain = state.units.find((unit) => unit.id === id)?.chain;
  return chain?.round === state.round && chain.side === 0 ? chain : undefined;
};
// A skill on somebody a teammate has just hit with one
const followUp = (field: Field) => field.blows().filter(isSkill).find(({ target }) => {
  const chain = chainOn(field, target);
  return chain && chain.last !== field.actor().id;
});

// Teammates who still have their turn in this round
const later = (field: Field) => field.state.order.slice(field.state.turn + 1).filter((id) => ours(field).some((unit) => unit.id === id));
interface Opening { first: Blow; then: Blow; by: string }
// A skill that somebody else could follow up
function opening(field: Field): Opening | undefined {
  const answers = later(field).flatMap((by) => field.blows(by).filter(isSkill).map((then) => ({ by, then })));
  return field.blows().filter(isSkill).flatMap((first) => answers.filter(({ then }) => then.target === first.target).map((answer) => ({ first, ...answer })))[0];
}

export const oneChain = ({ hint }: Hinted): Goal => ({
  hint, task: 'Make one Chain: two skills on one foe in one round',
  met: {
    when: ({ events }) => events.some(({ t }) => t === 'chain'),
    says: (told) => {
      const target = told.events.flatMap((event) => (event.t === 'chain' ? [event.unit] : []))[0]!;
      const alone = told.had({ before: ({ units }) => { for (const unit of units) delete unit.chain; } });
      return came('A Chain', `The second skill on ${nameOf(told, target)} in one round, and it hit harder for that.`, [['As a link', told.dealt(target)], ['On its own', alone.dealt(target)]]);
    },
  },
  nears: {
    when: ({ before, action }) => {
      const after = before.after(action)!;
      return later(before).length > 0 && after.state.units.some(({ id }) => chainOn(after, id)?.last === before.actor().id);
    },
    says: () => came('The first link', 'One skill has landed. If the next one of you uses a skill on the same foe, that is a Chain.'),
  },
  way: (field) => {
    const next = followUp(field);
    if (next) return {
      task: `Make the Chain: ${next.name} on ${nameOf(field, next.target)}`, does: next.card, to: [next.target],
      refusal: `A skill has just landed on ${nameOf(field, next.target)}. Another one on the same foe makes it a Chain.`,
    };
    const start = opening(field)?.first;
    return start ? {
      task: `Begin a Chain: ${start.name} on ${nameOf(field, start.target)}`, does: start.card, to: [start.target],
      refusal: 'A Chain begins with a skill, on a foe that somebody else can hit right after.',
    } : null;
  },
  missed: (told, way) => {
    const { before } = told;
    if (followUp(before)) return came('Nobody followed up', `${before.actor().name} had a skill ready for the second link.`, sideBySide(told, way));
    const { first, then, by } = opening(before)!;
    const linked = before.after(doing(first))!.forecast(then.card, then.target, by);
    return came('No first link', `${first.name} would have begun a Chain, and then ${then.name} from ${nameOf(told, by)} hits harder.`, [[`${then.name}, linked`, linked], ['On its own', then.damage]]);
  },
});
