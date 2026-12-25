import type { RosterSort, SortWay } from '@hollowtide/contracts'

export interface Order { sort: RosterSort; way: SortWay }

interface SortWords { name: string; down: string; up: string }
// Down is the natural way of each
export const SORT_WORDS: Record<RosterSort, SortWords> = {
  tier: { name: 'Rarity', down: 'Rarest first', up: 'Commonest first' },
  newest: { name: 'Newest', down: 'Newest first', up: 'Oldest first' },
  level: { name: 'Level', down: 'Highest level first', up: 'Lowest level first' },
  element: { name: 'Element', down: 'Tide to lumen', up: 'Lumen to tide' },
  name: { name: 'Name', down: 'A to Z', up: 'Z to A' },
  power: { name: 'Power', down: 'Strongest first', up: 'Weakest first' },
  affinity: { name: 'Bond', down: 'Closest first', up: 'Shyest first' },
}
export const SORTS = Object.keys(SORT_WORDS) as RosterSort[]

export const wordsOf = ({ sort, way }: Order) => SORT_WORDS[sort][way]
export const turned = ({ sort, way }: Order): Order => ({ sort, way: way === 'down' ? 'up' : 'down' })
export const sortOf = (value: unknown) => SORTS.find((sort) => sort === value)
export const wayOf = (value: unknown): SortWay => (value === 'up' ? 'up' : 'down')
