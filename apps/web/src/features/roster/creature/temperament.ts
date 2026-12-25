import type { CreatureView, Stats } from '@hollowtide/contracts'

export const STAT_NAMES: Record<keyof Stats, string> = { hp: 'health', atk: 'attack', def: 'defence', spd: 'speed' }
export const STAT_ORDER: readonly (keyof Stats)[] = ['hp', 'atk', 'def', 'spd']

type Temperament = CreatureView['temperament']
const MANNER: Record<Temperament['id'], string> = {
  even: 'takes the day as it comes',
  fierce: 'goes in first and thinks later',
  stout: 'plants its feet and stays there',
  fleet: 'is gone before you finish the sentence',
  hale: 'shrugs off what others would feel',
  sly: 'would rather not be there when it lands',
  stern: 'gives nothing away for free',
  wild: 'forgets to look after itself',
}

export const mannerOf = ({ id }: Temperament) => MANNER[id]
export const effectOf = ({ up, down }: Temperament) => (up && down ? `More ${STAT_NAMES[up]}, less ${STAT_NAMES[down]}` : 'Nothing raised, nothing lowered')
export const trendOf = ({ up, down }: Temperament, stat: keyof Stats) => (up === stat ? 'up' : down === stat ? 'down' : null)
