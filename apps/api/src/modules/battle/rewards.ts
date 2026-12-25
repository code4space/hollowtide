import type { UnitSummary } from '@hollowtide/contracts';
import { getSpecies, spriteOf } from '../../content/species.js';
import type { BattleState } from '../../engine/types.js';
import { featsOf } from './feats.js';

// Same order as the units of the battle
export const summaryOf = (state: BattleState): UnitSummary[] => state.units.map((unit) => {
  const { dealt, taken, healed, shielded, knockouts } = featsOf(state, unit.id);
  return { name: unit.name, sprite: spriteOf(getSpecies(unit.speciesId)), element: unit.elements[0]!, dealt, taken, healed, shielded, knockouts, fainted: unit.hp <= 0 };
});
