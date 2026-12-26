import { WEATHERS } from '../../weather.js';
import type { Blow, Field, Goal } from '../types.js';
import { came, under } from '../types.js';
import { askFor, chosen, plainest, sideBySide, type Hinted } from './shared.js';

const ROUNDS = 2;
const isLifted = ({ state: { weather } }: Field, { element, effect }: Blow) =>
  weather !== null && effect !== 'resist' && WEATHERS[weather.id].elements.includes(element);

export const withTheSky = ({ hint, keeps }: Hinted & { keeps: string[] }): Goal => ({
  hint, keeps, task: 'Hit once with an element this sky lifts',
  upkeep: (stage) => stage.weather(ROUNDS),
  met: {
    when: (told) => { const blow = chosen(told, told.action); return blow !== undefined && isLifted(told.before, blow); },
    says: (told) => {
      const { target } = chosen(told, told.action)!;
      return came('With the weather', 'That was the element this sky lifts, on somebody who minds it.', [
        ['Under this sky', told.dealt(target)], ['Under an empty one', told.had({ before: under(null) }).dealt(target)],
      ]);
    },
  },
  way: (field) => {
    const blow = plainest(field.blows().filter((one) => isLifted(field, one)));
    return blow ? askFor(field, blow, 'The sky shows two elements. One of your moves has the same mark, and that is the one it lifts.') : null;
  },
  missed: (told, way) => came('The sky was yours', 'You had something ready that this weather lifts. It would have been the better hit.', sideBySide(told, way)),
});
