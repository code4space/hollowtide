import type { Who } from '../../../life/who'
import type { Habit, Mark } from './habits'
import type { Place } from './places'
import type { Step } from '../../../life/ground'

export type Act =
  | 'greet' | 'walk' | 'climb' | 'sit' | 'look' | 'sleep' | 'warm' | 'splash' | 'watch' | 'nibble' | 'stretch' | 'shake'
  | 'quirk' | 'chase' | 'flee' | 'tumble' | 'petted'

export interface Kin {
  id: string
  sprite: string
  habit: Habit
  who?: Who
  x: number
  y: number
  z: number
  // Where it faces: side to side, and away from us
  side: 1 | -1
  back: boolean
  act: Act
  // Seconds in this act, and when it ends
  age: number
  until: number
  place: string | null
  path: readonly Step[]
  // Off the floor while it hops up or down
  leap: { from: readonly [number, number, number]; to: readonly [number, number, number]; age: number } | null
  // Playmate
  mate: string | null
  gives: Mark | null
  // What follows, if it is already decided
  after: Act | null
}

export interface Crew { kin: readonly Kin[]; places: readonly Place[]; hour: number; time: number }

export const placeOf = (crew: Pick<Crew, 'places'>, kin: Kin) => crew.places.find(({ id }) => id === kin.place)

const BY_PLACE: Record<Place['kind'], Partial<Record<Act, string>>> = {
  fire: { sit: 'Sitting by the fire', warm: 'Warming up by the fire', sleep: 'Asleep by the fire', look: 'Watching the sparks' },
  kettle: { sit: 'Minding the kettle', look: 'Minding the kettle', warm: 'Minding the kettle' },
  pool: { sit: 'Sitting by the pool', splash: 'Splashing in the pool', look: 'Looking into the pool' },
  shade: { sit: 'Resting in the shade', sleep: 'Asleep under the awning', look: 'Sitting under the awning' },
  stone: { sit: 'Sitting on the flat stone', sleep: 'Asleep on the warm stone', look: 'Looking around' },
  top: { sit: 'Sitting on the highest crate', sleep: 'Asleep on the highest crate', look: 'Looking down on everyone', nibble: 'Nibbling at the crate' },
  log: { sit: 'Warming its back at the fire', look: 'Watching the sparks', nibble: 'Peeling the bark', sleep: 'Asleep on the log' },
  net: { sit: 'Sitting in the net pile', sleep: 'Asleep in the net pile', look: 'Tangled, and fine with it' },
  plank: { sit: 'Waiting to set sail', look: 'Watching the ferry', nibble: 'Nibbling at the rope' },
  edge: { sit: 'Looking out to sea', watch: 'Watching the gulls', look: 'Looking at the wave' },
  open: { sit: 'Taking a rest', look: 'Looking around', nibble: 'Found a crumb' },
}
const ALWAYS: Partial<Record<Act, string>> = {
  greet: 'Happy to see you', walk: 'Going for a stroll', climb: 'Hopping up', stretch: 'Having a stretch', shake: 'Shaking itself out',
  chase: 'Playing catch', flee: 'Playing catch', tumble: 'Playing, elbows and all', sleep: 'Asleep', watch: 'Watching the gulls',
}

export function doing(crew: Pick<Crew, 'places'>, kin: Kin): string {
  if (kin.act === 'petted') return kin.habit.pet.says
  if (kin.act === 'quirk') return kin.habit.quirk.says
  const place = placeOf(crew, kin)
  return (place && BY_PLACE[place.kind][kin.act]) ?? ALWAYS[kin.act] ?? 'Looking around'
}
