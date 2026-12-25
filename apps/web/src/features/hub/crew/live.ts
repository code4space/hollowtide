import type { Random } from '../../../life/random'
import { placeOf, type Act, type Crew, type Kin } from './kin'
import { lengthOf, pastime, pickPlace, playful, restless } from './mind'
import type { Place } from './places'
import { speedOf } from '../../../life/gait'
import { route, type Ground, type Step } from '../../../life/ground'
import { stroll, way } from './ways'

// Up on its feet before it leaves
const GETTING_UP: Partial<Record<Act, number>> = { sleep: 1.6, warm: 0.6, sit: 0.6, quirk: 0.6 }
const pacing = (age: number) => (age < 0 ? 0 : Math.min(1, 0.3 + age * 2))
// Higher takes longer
export const leapTime = ({ from, to }: NonNullable<Kin['leap']>) => 0.5 + Math.abs(to[2] - from[2]) * 0.004
const PLAY = 0.05
const CHOICES = 5
const ROOM_TO_PLAY = 240

export const begin = (kin: Kin, act: Act, random: Random, more: Partial<Kin> = {}): Kin => ({ ...kin, act, age: 0, until: lengthOf(act, random), ...more })

const settle = (kin: Kin, { x, y, z, side, back = false }: Place): Kin => ({ ...kin, x, y, z, side, back })

// Somewhere new if the way is free, else out and home again
function setOut(crew: Crew, kin: Kin, ground: Ground, random: Random): Kin {
  const here = placeOf(crew, kin)
  const down = here && (here.z > 4 || here.step[0] !== here.x) ? here.step : null
  const from = down ?? ([kin.x, kin.y] as const)
  const leap = down ? { from: [kin.x, kin.y, kin.z] as const, to: [down[0], down[1], 0] as const, age: 0 } : null
  const age = -(GETTING_UP[kin.act] ?? 0.2)
  const go = (place: Place, path: Kin['path']) => begin(kin, 'walk', random, { place: place.id, path, leap: leap && { ...leap, age }, back: false, ...(!leap && { age }) })
  for (let i = 0; i < CHOICES; i++) {
    const goal = pickPlace(crew, kin, random)
    const path = goal && way(crew, kin, ground, from, goal.step)
    if (path) return go(goal, path)
  }
  if (here) {
    const round = stroll(crew, kin, ground, from, here.step, random)
    return round ? go(here, round) : begin(kin, 'look', random)
  }
  // Nobody stays in the middle of the quay
  const goal = pickPlace(crew, kin, random)
  return goal ? go(goal, route(ground, from, goal.step) ?? [goal.step]) : begin(kin, 'look', random)
}

function arrive(crew: Crew, kin: Kin, random: Random): Kin {
  const place = placeOf(crew, kin)
  if (!place) return begin(kin, 'look', random, { path: [] })
  const near = Math.hypot(place.x - kin.x, place.y - kin.y) < 3 && place.z < 4
  if (near) return begin(settle(kin, place), pastime(crew, kin, random), random, { path: [] })
  return begin(kin, 'climb', random, { path: [], side: place.x >= kin.x ? 1 : -1, back: false, leap: { from: [kin.x, kin.y, kin.z], to: [place.x, place.y, place.z], age: 0 } })
}

function fly(crew: Crew, kin: Kin, dt: number, random: Random): Kin {
  const { from, to, age } = kin.leap!
  const share = Math.min(1, Math.max(0, (age + dt) / leapTime(kin.leap!)))
  const arc = Math.sin(share * Math.PI) * (10 + Math.abs(to[2] - from[2]) * 0.3)
  // Lands in front of or behind the thing early enough
  const y = to[2] > from[2] ? to[1] : from[1] + (to[1] - from[1]) * Math.min(1, share * 3)
  // Rows change at once, the eye sees one smooth arc
  const seen = from[1] - from[2] + (to[1] - to[2] - from[1] + from[2]) * share
  const moved = { ...kin, x: from[0] + (to[0] - from[0]) * share, y, z: y - seen + arc, leap: { from, to, age: age + dt } }
  if (share < 1) return moved
  const landed = { ...moved, x: to[0], y: to[1], z: to[2], leap: null }
  const place = placeOf(crew, landed)
  return landed.act === 'climb' && place ? begin(settle(landed, place), pastime(crew, landed, random), random) : landed
}

function walk(crew: Crew, kin: Kin, dt: number, random: Random, hurry = 1): Kin {
  const [next, ...rest] = kin.path
  if (!next) return arrive(crew, kin, random)
  const [dx, dy] = [next[0] - kin.x, next[1] - kin.y]
  const far = Math.hypot(dx, dy * 1.6)
  const step = speedOf(kin.habit.gait) * hurry * pacing(kin.age) * dt
  const side = Math.abs(dx) > 2 ? (dx > 0 ? 1 : -1) : kin.side
  if (far <= step) return { ...kin, x: next[0], y: next[1], path: rest }
  return { ...kin, x: kin.x + (dx / far) * step, y: kin.y + (dy / far) * step, side, back: dy < -4 && Math.abs(dy) * 1.6 > Math.abs(dx) * 0.7 }
}

const PLAYROOM = 58
function romp(crew: Crew, kin: Kin, dt: number, ground: Ground, random: Random): Kin {
  const mate = crew.kin.find(({ id }) => id === kin.mate)
  if (!mate || mate.mate !== kin.id) return setOut(crew, { ...kin, mate: null }, ground, random)
  if (kin.act === 'tumble') return { ...kin, side: mate.x >= kin.x ? 1 : -1 }
  if (kin.act === 'flee' && !kin.path.length) {
    const x = Math.min(ground.right - 30, Math.max(ground.left + 30, kin.x + (random() < 0.5 ? -1 : 1) * (50 + random() * 70)))
    const y = ground.back + 30 + random() * (ground.front - ground.back - 36)
    const to: Step = [x, y]
    return { ...kin, path: way(crew, kin, ground, [kin.x, kin.y], to) ?? [to] }
  }
  if (kin.act === 'chase') {
    if (Math.abs(mate.x - kin.x) < PLAYROOM && Math.abs(mate.y - kin.y) < 14) return kin
    return walk(crew, { ...kin, path: [[mate.x + (kin.x < mate.x ? -PLAYROOM : PLAYROOM), mate.y + 1]] }, dt, random, 1.7)
  }
  return walk(crew, kin, dt, random, 1.8)
}

function next(crew: Crew, kin: Kin, ground: Ground, random: Random): Kin {
  if (kin.after) return begin(kin, kin.after, random, { after: null })
  if (kin.act === 'chase' || kin.act === 'flee') return begin(kin, 'tumble', random, { path: [], back: false })
  if (kin.act === 'petted' && kin.place && !kin.path.length) return begin(kin, 'sit', random)
  if (kin.act === 'tumble' || kin.act === 'greet' || !kin.place || restless(kin, random)) return setOut(crew, { ...kin, mate: null }, ground, random)
  return begin(kin, pastime(crew, kin, random), random)
}

// Two who feel like it leave their places to play
function invite(crew: Crew, ground: Ground, random: Random): Crew {
  if (ground.right - ground.left < ROOM_TO_PLAY) return crew
  const ready = crew.kin.filter((kin) => playful(kin) && kin.z < 4 && !kin.leap)
  if (ready.length < 2 || random() > PLAY) return crew
  const [a, b] = random() < 0.5 ? [ready[0]!, ready[1]!] : [ready[1]!, ready[0]!]
  const joined = (kin: Kin) => (kin.id === a.id ? begin(kin, 'chase', random, { mate: b.id, place: null, back: false }) : kin.id === b.id ? begin(kin, 'flee', random, { mate: a.id, place: null, back: false, path: [] }) : kin)
  return { ...crew, kin: crew.kin.map(joined) }
}

export function live(crew: Crew, dt: number, ground: Ground, random: Random): Crew {
  let now: Crew = { ...crew, time: crew.time + dt }
  if (Math.floor(now.time) !== Math.floor(crew.time)) now = invite(now, ground, random)
  for (const { id } of now.kin) {
    let kin = now.kin.find((one) => one.id === id)!
    kin = { ...kin, age: kin.age + dt }
    if (kin.leap) kin = fly(now, kin, dt, random)
    else if (kin.act === 'walk') kin = walk(now, kin, dt, random)
    else if (kin.mate && kin.act !== 'petted') kin = romp(now, kin, dt, ground, random)
    if (!kin.leap && kin.act !== 'walk' && kin.age >= kin.until) kin = next(now, kin, ground, random)
    const moved = kin
    now = { ...now, kin: now.kin.map((one) => (one.id === id ? moved : one)) }
  }
  return now
}

export interface Member { id: string; sprite: string; habit: Kin['habit'] }

const TRIES = 40

function seat(members: readonly Member[], places: readonly Place[], hour: number, random: Random): Crew | null {
  let crew: Crew = { kin: [], places, hour, time: 0 }
  for (const member of members) {
    const kin: Kin = {
      ...member, x: 0, y: 0, z: 0, side: 1, back: false, act: 'greet', age: 0, until: 2.4 + random(), place: null, path: [], leap: null, mate: null, gives: null, after: null,
    }
    const place = pickPlace({ ...crew, kin: [...crew.kin, kin] }, kin, random)
    if (!place) return null
    crew = { ...crew, kin: [...crew.kin, { ...settle({ ...kin, place: place.id }, place), back: false }] }
  }
  return crew
}

const [FIRST, APART, BUSY] = [0.5, 1.4, 3.6]

// Hello one by one, and one finishes something first
function welcome(crew: Crew, random: Random): Crew {
  const busy = crew.kin.length > 1 ? Math.floor(random() * crew.kin.length) : -1
  let turn = 0
  return {
    ...crew,
    kin: crew.kin.map((kin, i) => {
      if (i !== busy) return { ...kin, age: -(FIRST + turn++ * APART) }
      const act = pastime(crew, kin, random)
      return begin(kin, act === 'sleep' ? 'stretch' : act, random, { until: BUSY + random(), after: 'greet' })
    }),
  }
}

// Everybody is already somewhere when the screen opens
export function gather(members: readonly Member[], places: readonly Place[], hour: number, random: Random): Crew {
  for (let i = 0; i < TRIES; i++) {
    const crew = seat(members, places, hour, random)
    if (crew) return welcome(crew, random)
  }
  // Too little room, so the youngest waits out of sight
  return members.length ? gather(members.slice(0, -1), places, hour, random) : { kin: [], places, hour, time: 0 }
}

export function pet(crew: Crew, id: string, random: Random): Crew {
  return { ...crew, kin: crew.kin.map((kin) => (kin.id === id && !kin.leap ? begin(kin, 'petted', random, { back: false, gives: kin.habit.pet.gives }) : kin)) }
}

// Turns heads towards the pointer, sleepers do not care
export function notice(crew: Crew, x: number, y: number): Crew {
  const calm = new Set<Act>(['sit', 'look', 'warm'])
  return {
    ...crew,
    kin: crew.kin.map((kin) => (calm.has(kin.act) && Math.hypot(x - kin.x, (y - kin.y + kin.z + 40) * 0.8) < 110 && Math.abs(x - kin.x) > 10 ? { ...kin, side: x > kin.x ? 1 : -1, back: false } : kin)),
  }
}

// Stops for you, and forgets where it was going
export function attend(crew: Crew, id: string, random: Random): Crew {
  return {
    ...crew,
    kin: crew.kin.map((kin) => {
      if (kin.id !== id || kin.leap || kin.mate) return kin
      if (kin.act === 'walk') return begin(kin, 'look', random, { path: [], place: null, back: false })
      return { ...kin, until: Math.max(kin.until, kin.age + 0.6) }
    }),
  }
}

// A calm picture for those who want no motion
export const calm = (crew: Crew): Crew => ({ ...crew, kin: crew.kin.map((kin) => (kin.act === 'petted' && kin.age < kin.until ? kin : { ...kin, act: 'sit', age: 0.2, until: 1 })) })
