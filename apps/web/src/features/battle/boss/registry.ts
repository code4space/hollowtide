import type { BattleView, SleeperId } from '@hollowtide/contracts'
import { AXOLULLABY } from './axolullaby'
import { FUGURNACE } from './fugurnace'
import { HARROWHULL } from './harrowhull'
import { HOROLOGGERHEAD } from './horologgerhead'
import { TEMPESTEEL } from './tempesteel'
import type { SleeperShow } from './types'

export const SHOWS: Record<SleeperId, SleeperShow> = { harrowhull: HARROWHULL, axolullaby: AXOLULLABY, fugurnace: FUGURNACE, tempesteel: TEMPESTEEL, horologgerhead: HOROLOGGERHEAD }

// Null for everybody who is no Sleeper, or has no pictures yet
export const showOf = ({ boss }: Pick<BattleView, 'boss'>): SleeperShow | null => (boss?.sleeper && SHOWS[boss.sleeper.id]) || null
export const showNamed = (sprite: string): SleeperShow | null => Object.values(SHOWS).find(({ id }) => id === sprite) ?? null
export const pictureOf = (id: SleeperId, name: string) => `/sleepers/${id}/${name}.png`
