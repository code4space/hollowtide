import type { CreatureView, UnitView } from '@hollowtide/contracts'
import type { FamiliarProps } from './Familiar'

export type Who = Pick<FamiliarProps, 'seed' | 'nature' | 'mood' | 'rank' | 'look' | 'temperament'>

export const whoIs = ({ id, temperament, bond: { nature, mood, rank, look } }: Pick<CreatureView, 'id' | 'temperament' | 'bond'>): Who => ({ seed: id, temperament: temperament.id, nature, mood, rank, look })
// Beasts and strangers have no nature to tell
export const whoFights = ({ id, nature, rank, look }: UnitView): Who => ({ seed: id, nature, rank, look })
