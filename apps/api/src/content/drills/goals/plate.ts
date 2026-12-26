import type { Blow, Goal, Told } from '../types.js';
import { came } from '../types.js';
import { askFor, chosen, doing, nameOf, nameOfElement, plainest, sameMove, sideBySide, tollOf, type Hinted } from './shared.js';

const isWeak = ({ effect }: Blow) => effect === 'weak';
// The same move on somebody else
function elsewhere(told: Told): [string, number][] {
  const { card, target } = chosen(told, told.action)!;
  const other = told.before.blows().find((blow) => blow.card === card && blow.target !== target);
  return other ? [[`On ${nameOf(told, other.target)}`, tollOf(told, doing(other))]] : [];
}

export const oneWeakSpot = ({ hint, keeps }: Hinted & { keeps: string[] }): Goal => ({
  hint, keeps, unaided: true, task: 'Hit a weak spot. No numbers now, only the plates',
  met: {
    when: (told) => chosen(told, told.action)?.effect === 'weak',
    says: (told) => {
      const { target } = chosen(told, told.action)!;
      return came('You found it', `${nameOf(told, target)} fears that, and nobody had to tell you.`, [[`On ${nameOf(told, target)}`, told.dealt(target)], ...elsewhere(told)]);
    },
  },
  way: (field) => {
    const blow = plainest(field.blows().filter(isWeak));
    return blow ? askFor(field, blow, 'Compare the element on the card with those behind "Weak" on the plates. One pair matches.') : null;
  },
  missed: (told, way) => {
    const better = sameMove(told, isWeak, way);
    const blow = chosen(told, better)!;
    return came('Past the weak spot', `${nameOf(told, blow.target)} fears ${nameOfElement(blow)}. It says so behind "Weak", on the plate.`, sideBySide(told, better));
  },
});
