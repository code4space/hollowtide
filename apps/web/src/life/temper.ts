import type { AffinityRank, MoodId, NatureId } from '@hollowtide/contracts'
import { habitOf, type Habit, type Show } from '../features/hub/crew/habits'
import type { ActName } from './acts'
import { clamp } from './body'
import { seeded, seedOf, type Random } from './random'

// Who it is. Everything but the form may be left out
export interface Soul {
  form: string
  // Two of a kind never move in step, usually the creature id
  seed?: string
  nature?: NatureId | null
  mood?: MoodId | null
  rank?: AffinityRank | null
  temperament?: string
}
export type Place = 'standing' | 'walking' | 'friend' | 'player' | 'battle' | 'result' | 'page'
export interface Scene {
  place: Place
  hour?: number
  // Hardly any health left, itself or somebody beside it
  tired?: boolean
  friendLow?: boolean
  outcome?: 'won' | 'lost'
}
export type Weights = Partial<Record<ActName, number>>

export const FRIENDLY = 2
export const DEVOTED = 4

const EVERYONE: Weights = { look: 4, glance: 5, stretch: 2, shake: 2, shift: 4, nibble: 1.5, rest: 2.5, sleep: 0.4, skip: 1, hum: 0.8 }

const BY_NATURE: Record<NatureId, Weights> = {
  playful: { bounce: 11, pounce: 8, twirl: 7, skip: 6, wiggle: 3, hum: 2, rest: 0.8, sleep: 0.1, shift: 2 },
  shy: { peek: 11, shrink: 6, fidget: 8, glance: 8, look: 2, skip: 0.2, hum: 0.3 },
  curious: { inspect: 11, tilt: 10, tiptoe: 6, look: 8, glance: 6, nibble: 3, rest: 1.2, sleep: 0.1 },
  sleepy: { yawn: 9, nod: 9, rest: 10, sleep: 7, stretch: 5, look: 1.5, glance: 1.5, skip: 0, shake: 0.6 },
  mischievous: { sneak: 9, snicker: 9, feint: 7, pounce: 3, glance: 7, skip: 2, rest: 1 },
  protective: { guard: 11, scan: 11, stamp: 5, look: 4, shift: 3, nibble: 0.5, rest: 1.2, sleep: 0.1, skip: 0.1 },
  affectionate: { nuzzle: 10, wiggle: 8, gaze: 9, hum: 4, skip: 2, rest: 2.5 },
}
const BY_MOOD: Record<MoodId, Weights> = {
  content: { hum: 3, stretch: 1 },
  playful: { bounce: 6, skip: 4, twirl: 2, wiggle: 2 },
  sleepy: { yawn: 7, nod: 5, rest: 7, sleep: 5 },
  hungry: { beg: 9, nibble: 5 },
  curious: { tilt: 5, inspect: 5, look: 3 },
  proud: { strut: 9, own: 2, guard: 1 },
  shaken: { tremble: 6, shrink: 5, look: 3 },
}
const BY_PLACE: Partial<Record<Place, Weights>> = {
  friend: { skip: 2, hum: 1.5, inspect: 2 },
  player: { look: -2, tilt: 1 },
}
const TOWARDS_YOU: Record<NatureId, Weights> = {
  playful: { beckon: 7 }, shy: { peek: 5 }, curious: { tilt: 5 }, sleepy: { nod: 2 }, mischievous: { snicker: 4 }, protective: { guard: 4 }, affectionate: { nuzzle: 8, gaze: 6 },
}
const SHOWN_AS: Record<Show, ActName> = {
  polish: 'polish', whistle: 'whistle', doze: 'rest', box: 'box', sing: 'sing', bow: 'bow', watch: 'watch', glow: 'glow', puff: 'puff', splash: 'splash',
  spin: 'twirl', shake: 'shake', still: 'still', nibble: 'nibble', dash: 'dash',
}
export const actOfShow = (show: Show) => SHOWN_AS[show]

const IN_A_FIGHT: Record<NatureId, Weights> = {
  playful: { bob: 12, feint: 3, twirl: 1.5 }, shy: { flinch: 7, shrink: 6, fidget: 6, glance: 3 }, curious: { sizeUp: 8, tilt: 7, glance: 4 },
  sleepy: { nod: 8, yawn: 5, shift: 3 }, mischievous: { feint: 9, snicker: 6, bob: 2 }, protective: { guard: 10, stamp: 6 }, affectionate: { wiggle: 5, look: 6, shift: 4 },
}
const AFTER_A_WIN: Record<NatureId, Weights> = {
  playful: { cheer: 5, bounce: 6, twirl: 5 }, shy: { blush: 4, wiggle: 3, peek: 3 }, curious: { tilt: 4, inspect: 4, pleased: 3 }, sleepy: { yawn: 6, nod: 4, pleased: 2 },
  mischievous: { snicker: 6, strut: 4, feint: 2 }, protective: { salute: 6, guard: 5, strut: 2 }, affectionate: { wiggle: 6, nuzzle: 6, cheer: 2 },
}
const AFTER_A_LOSS: Record<NatureId, Weights> = {
  playful: { droop: 4, fidget: 3, skip: 1 }, shy: { shrink: 6, tremble: 5 }, curious: { look: 5, sigh: 3 }, sleepy: { rest: 6, sigh: 4 },
  mischievous: { sigh: 4, sneak: 3, glance: 3 }, protective: { scan: 5, stretch: 2, guard: 4 }, affectionate: { gaze: 4, droop: 4, look: 3 },
}

// Told by their habits, for those the player does not know yet
function guess({ pep, company, quirk }: Habit, seed: number): NatureId {
  const likely: NatureId[] = quirk.show === 'doze' ? ['sleepy'] : company === 'none' ? ['shy', 'mischievous', 'protective'] : pep >= 4 ? ['playful', 'curious', 'mischievous']
    : pep === 3 ? ['curious', 'playful', 'affectionate'] : company === 'crowd' ? ['affectionate', 'protective', 'sleepy'] : ['protective', 'shy', 'curious']
  return likely[seed % likely.length]!
}

export interface Temper {
  nature: NatureId
  habit: Habit
  seed: number
  // Its own pace, reach and patience, all around 1
  tempo: number
  reach: number
  patience: number
  // 0 hardly moves, 1 cannot sit still
  energy: number
  talkative: number
  favourites: readonly ActName[]
}

const LIVELY: Record<NatureId, number> = { playful: 0.3, shy: -0.05, curious: 0.12, sleepy: -0.35, mischievous: 0.15, protective: -0.02, affectionate: 0.05 }
const LIVELY_MOOD: Record<MoodId, number> = { content: 0, playful: 0.2, sleepy: -0.25, hungry: 0, curious: 0.08, proud: 0.05, shaken: -0.12 }
const FAVOURITES: readonly ActName[] = ['look', 'glance', 'stretch', 'shake', 'shift', 'nibble', 'hum', 'skip']

export function temperOf(soul: Soul): Temper {
  const seed = seedOf(`${soul.seed ?? ''}/${soul.form}`)
  const habit = habitOf(soul.form, soul.temperament)
  const nature = soul.nature ?? guess(habit, seed)
  const random = seeded(seed)
  const around = (spread: number) => 1 + (random() * 2 - 1) * spread
  const energy = clamp(0.1 + habit.pep * 0.14 + LIVELY[nature] + (soul.mood ? LIVELY_MOOD[soul.mood] : 0) + (random() - 0.5) * 0.12, 0.05, 1)
  const [tempo, reach, patience, talkative] = [around(0.13) * (0.88 + energy * 0.22), around(0.12) * (0.88 + energy * 0.2), around(0.25), around(0.4)]
  const favourites = [pick(random), pick(random)]
  return { nature, habit, seed, tempo, reach, patience, energy, talkative, favourites }
}
const pick = (random: Random) => FAVOURITES[Math.floor(random() * FAVOURITES.length)]!

export const isNight = (hour: number) => hour < 6 || hour >= 21

// How likely each act is, here and now
export function weigh(soul: Soul, temper: Temper, scene: Scene): Weights {
  const { nature, habit } = temper
  const chances: Weights = {}
  const add = (weights: Weights | undefined, share = 1) => {
    for (const [name, weight] of Object.entries(weights ?? {})) chances[name as ActName] = (chances[name as ActName] ?? 0) + weight * share
  }
  if (scene.place === 'battle') return fighting(nature, scene)
  if (scene.outcome) {
    add((scene.outcome === 'won' ? AFTER_A_WIN : AFTER_A_LOSS)[nature])
    add({ look: 1, shift: 1.5, glance: 1 })
    return chances
  }
  // What is typical for it counts instead of the usual
  add({ ...EVERYONE, ...BY_NATURE[nature] })
  if (soul.mood) add(BY_MOOD[soul.mood], soul.mood === 'content' ? 1 : 1.2)
  add(BY_PLACE[scene.place])
  if (scene.place === 'player' || scene.place === 'page') add(TOWARDS_YOU[nature], scene.place === 'player' ? 1 : 0.4)
  add({ [SHOWN_AS[habit.quirk.show]]: 5 })
  for (const favourite of temper.favourites) if (chances[favourite]) chances[favourite] *= 1.7
  known(chances, soul.rank ?? 1)
  rested(chances, temper, scene)
  for (const name of Object.keys(chances) as ActName[]) if (chances[name]! <= 0) delete chances[name]
  return chances
}

// Trust shows
function known(chances: Weights, rank: AffinityRank) {
  if (rank >= FRIENDLY) chances.own = (chances.own ?? 0) + 5
  else delete chances.own
  if (rank === 0) for (const name of ['nuzzle', 'gaze', 'wiggle', 'beckon', 'hum'] as const) if (chances[name]) chances[name] *= 0.2
  if (rank === 0) chances.glance = (chances.glance ?? 0) + 6
  if (rank >= DEVOTED) chances.gaze = (chances.gaze ?? 0) + 3
}

function rested(chances: Weights, { energy, habit }: Temper, { hour }: Scene) {
  const tiredness = 1.7 - energy * 1.5
  for (const name of ['rest', 'sleep', 'yawn', 'nod'] as const) if (chances[name]) chances[name] *= tiredness
  if (hour === undefined || isNight(hour) === (habit.nightly ?? false)) return
  chances.sleep = (chances.sleep ?? 0) + 5
  chances.yawn = (chances.yawn ?? 0) + 4
  chances.rest = (chances.rest ?? 0) + 3
}

function fighting(nature: NatureId, { tired, friendLow }: Scene): Weights {
  if (tired) return { pant: 14, shift: 1, ...(nature === 'protective' && friendLow && { stepUp: 5 }) }
  const helps = friendLow && (nature === 'protective' ? { stepUp: 16 } : nature === 'affectionate' ? { look: 14 } : nature === 'shy' ? { flinch: 12 } : {})
  return { shift: 2, sizeUp: 1.5, ...IN_A_FIGHT[nature], ...helps }
}
