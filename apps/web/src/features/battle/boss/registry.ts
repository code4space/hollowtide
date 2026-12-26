import type { BattleView, SleeperId } from '@hollowtide/contracts'
import { HARROWHULL } from './harrowhull'
import type { SleeperShow } from './types'

export const SHOWS: Partial<Record<SleeperId, SleeperShow>> = { harrowhull: HARROWHULL }

// Null for everybody who is no Sleeper, or has no pictures yet
export const showOf = ({ boss }: Pick<BattleView, 'boss'>): SleeperShow | null => (boss?.sleeper && SHOWS[boss.sleeper.id]) || null
export const showNamed = (sprite: string): SleeperShow | null => Object.values(SHOWS).find(({ id }) => id === sprite) ?? null
export const pictureOf = (id: SleeperId, name: string) => `/sleepers/${id}/${name}.png`
