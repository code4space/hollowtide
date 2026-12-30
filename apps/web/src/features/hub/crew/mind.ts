import type { Random } from '../../../life/random'
import { placeOf, type Act, type Crew, type Kin } from './kin'
import { clash, type Place } from './places'

type Wish = { act: Act; weight: number }

export const isNight = (hour: number) => hour >= 21.5 || hour < 6
const SOFT = new Set<Place['kind']>(['shade', 'net', 'stone', 'log', 'fire', 'top'])
// Best seats of the picture, everybody wants them
const FRONT: Partial<Record<Place['kind'], number>> = { log: 6, stone: 6 }

// Free means nobody there, and nobody whose face it would hide
export function freePlaces({ kin, places }: Crew, me: Kin): Place[] {
  const taken = kin.filter(({ id }) => id !== me.id).flatMap((other) => places.filter(({ id }) => id === other.place))
  return places.filter((place) => place.id !== me.place && !taken.some((other) => other.id === place.id || clash(place, other)))
}

function weigh(wishes: readonly Wish[], random: Random): Act {
  const total = wishes.reduce((sum, { weight }) => sum + weight, 0)
  let at = random() * total
  for (const { act, weight } of wishes) {
    at -= weight
    if (at <= 0) return act
  }
  return wishes.at(-1)!.act
}

// How sleepy, 0 to 1
export const drowse = ({ habit }: Kin, hour: number) => (isNight(hour) === !habit.nightly ? 0.5 : 0.02) + (5 - habit.pep) * 0.05

// What it does where it is
export function pastime(crew: Crew, kin: Kin, random: Random): Act {
  const place = placeOf(crew, kin)
  if (!place) return 'look'
  const { quirk, pep } = kin.habit
  const asleep = SOFT.has(place.kind) ? drowse(kin, crew.hour) * 9 : 0
  return weigh([
    { act: 'sit', weight: 6 - pep }, { act: 'look', weight: 2 }, { act: 'stretch', weight: 0.7 }, { act: 'shake', weight: 0.6 },
    { act: 'sleep', weight: asleep },
    { act: 'quirk', weight: quirk.at === place.kind ? 7 : quirk.at === 'any' ? 3 : 0 },
    { act: 'warm', weight: place.kind === 'fire' || place.kind === 'log' ? 3 : 0 }, { act: 'splash', weight: place.kind === 'pool' ? 3 : 0 },
    { act: 'watch', weight: place.kind === 'edge' ? 4 : 0 }, { act: 'nibble', weight: place.kind === 'top' || place.kind === 'plank' || place.kind === 'open' ? 1.2 : 0 },
  ].filter(({ weight }) => weight > 0) as Wish[], random)
}

// Favourites first, the rest now and then
export function pickPlace(crew: Crew, kin: Kin, random: Random): Place | null {
  const { likes, gait, company } = kin.habit
  const fits = ({ kind }: Place) => likes.includes(kind) || (kind !== 'kettle' && (kind !== 'top' || gait !== 'heavy'))
  const free = freePlaces(crew, kin).filter(fits)
  if (!free.length) return null
  const alone = company === 'none'
  const rated = free.map((place) => {
    const rank = likes.indexOf(place.kind)
    const near = Math.min(...crew.kin.filter(({ id }) => id !== kin.id).map((other) => Math.abs(other.x - place.x)), 400)
    return { place, weight: ((rank < 0 ? 0.5 : 8 - rank * 2) + (FRONT[place.kind] ?? 0)) * (alone ? 0.3 + near / 200 : 1) }
  })
  let at = random() * rated.reduce((sum, { weight }) => sum + weight, 0)
  for (const { place, weight } of rated) {
    at -= weight
    if (at <= 0) return place
  }
  return rated.at(-1)!.place
}

const LENGTH: Record<Act, readonly [number, number]> = {
  greet: [2.4, 1], walk: [30, 0], climb: [2, 0], sit: [5, 6], look: [4, 3], sleep: [16, 20], warm: [6, 6], splash: [3, 2.5], watch: [7, 8],
  nibble: [3, 3], stretch: [1.6, 0.4], shake: [1.1, 0.3], quirk: [5, 4], chase: [5, 2], flee: [5, 2], tumble: [2.2, 0.8], petted: [2.6, 0],
}
export const lengthOf = (act: Act, random: Random) => LENGTH[act][0] + LENGTH[act][1] * random()

// Would it rather move on, less so from a front seat
export const restless = ({ habit, place }: Kin, random: Random) => random() < (0.12 + habit.pep * 0.11) * (place && place in FRONT ? 0.55 : 1)

export const playful = ({ habit, act }: Kin) => habit.company !== 'none' && habit.pep >= 3 && (act === 'sit' || act === 'look')
