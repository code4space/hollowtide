import { around, during, keys, leap, sum, sway, swell, type Curve } from './curves'
import { F } from './frames'
import type { Sign } from './signs'

export type Call = 'idle' | 'happy' | 'curious' | 'sleepy' | 'attack' | 'skill' | 'hurt' | 'faint' | 'grow'
export type Posture = 'up' | 'down' | 'asleep'
// Where a walker takes it, for scenes with room
export type Goal = 'near' | 'away' | 'front' | 'back'
type Step = readonly [frame: number, seconds: number]
type Span = readonly [from: number, to: number]

export interface Act {
  // One beat: each frame and how long it stays
  frames: readonly Step[]
  // Fewest and most beats, one if nothing is said
  beats?: readonly [number, number]
  // Smooth over a beat. Squash below 0 is flatter, grow is larger all round
  dx?: Curve
  lift?: Curve
  lean?: Curve
  squash?: Curve
  grow?: Curve
  // Parts of the beat in which it looks the other way, or shows its back
  away?: readonly Span[]
  behind?: readonly Span[]
  // Walks along dx, on its own feet
  strides?: true
  // Nothing may cut it short
  firm?: true
  // How it must be when this begins, and how it is afterwards
  posture?: Posture
  to?: Posture
  // Quiet enough for those who want little motion
  calm?: true
  call?: { call: Call; chance: number; at?: number }
  sign?: { sign: Sign; at: readonly number[] }
  // Seconds before it may come round again
  recover?: number
  goes?: Goal
}

const breaths = (each: number, times = 1): Step[] => Array.from({ length: times }, () => F.idle.map((frame): Step => [frame, each])).flat()
const says = (call: Call, chance: number, at = 0.2) => ({ call, chance, at })
const shows = (sign: Sign, ...at: number[]) => ({ sign, at })
// Out, a while there, and back
const visit = (value: number, there = 0.25, until = 0.8): Curve => keys([0, 0], [there, value], [until, value], [1, 0])
const landing = (depth: number, from: number, to: number): Curve => keys([0, 0], [from * 0.8, -depth], [(from + to) / 2, depth * 0.7], [to, 0], [(to + 1) / 2, -depth], [1, 0])

const [one, two, three, four] = [F.idle[0], F.idle[1], F.idle[2], F.idle[3]]

const defineActs = <Name extends string>(acts: Record<Name, Act>) => acts

export const ACTS = defineActs({
  // Between two acts
  breathe: { frames: breaths(0.2), lean: sway(0.008), calm: true },
  lounge: { frames: [[F.rest, 2.4]], posture: 'down', squash: swell(-0.02), calm: true },
  slumber: { frames: [[F.asleep, 1.7], [F.inhale, 1.7]], posture: 'asleep', squash: swell(0.02), sign: shows('sleep', 0.55), calm: true },

  // From one posture to the next
  settle: { frames: [[one, 0.14], [F.blink, 0.18], [F.rest, 0.4]], to: 'down', squash: swell(-0.05), calm: true },
  nodOff: { frames: [[F.rest, 0.5], [F.asleep, 0.35], [F.rest, 0.45], [F.asleep, 0.7]], posture: 'down', to: 'asleep', lean: keys([0, 0], [0.32, 0.05], [0.5, 0], [0.85, 0.05], [1, 0]), calm: true },
  wake: { frames: [[F.asleep, 0.3], [F.rest, 0.22], [F.asleep, 0.26], [F.rest, 0.42]], posture: 'asleep', to: 'down', squash: swell(0.03), calm: true },
  rise: { frames: [[F.rest, 0.16], [F.blink, 0.36], [one, 0.16]], posture: 'down', to: 'up', squash: keys([0, 0], [0.3, -0.05], [0.7, 0.07], [1, 0]), calm: true },

  // What everybody does now and then
  look: { frames: breaths(0.25, 2), away: [[0.28, 0.74]], calm: true, recover: 9 },
  glance: { frames: [[one, 0.3], [two, 0.55], [three, 0.35]], away: [[0.2, 0.72]], calm: true, recover: 8 },
  stretch: { frames: [[F.blink, 1.3], [one, 0.3]], squash: keys([0, 0], [0.19, -0.12], [0.6, 0.08], [0.9, 0], [1, 0]), recover: 26 },
  shake: { frames: [[F.blink, 0.8], [one, 0.12]], dx: sway(1.7, 6), lean: sway(0.035, 6), recover: 24 },
  shift: { frames: breaths(0.42), lean: sway(0.04), dx: sway(1), recover: 7 },
  nibble: { frames: [[F.sniff, 0.22], [F.chew, 0.2]], beats: [4, 8], lean: around(0.03, swell(0.02)), recover: 20 },
  rest: { frames: [[F.rest, 2.6]], posture: 'down', beats: [2, 4], squash: swell(-0.02), calm: true, recover: 14 },
  sleep: { frames: [[F.asleep, 1.7], [F.inhale, 1.7]], posture: 'asleep', beats: [4, 9], squash: swell(0.02), sign: shows('sleep', 0.55), call: says('sleepy', 0.25), calm: true, recover: 30 },
  skip: { frames: [[one, 0.1], [two, 0.24], [four, 0.1]], beats: [1, 2], lift: leap(0.2, 0.8, 5), squash: landing(0.05, 0.2, 0.8), recover: 12 },

  // Playful
  bounce: { frames: [[two, 0.08], [F.joy, 0.26], [one, 0.12]], beats: [2, 4], lift: leap(0.14, 0.82, 9), squash: landing(0.07, 0.14, 0.82), call: says('happy', 0.35), recover: 10 },
  pounce: {
    frames: [[F.windup, 0.62], [F.strike, 0.16], [F.joy, 0.26], [one, 0.3]], dx: sum(during(0, 0.4, sway(1.1, 4)), keys([0, 0], [0.44, -3], [0.66, 9], [0.8, 9], [1, 0])),
    lift: leap(0.46, 0.8, 8), squash: keys([0, 0], [0.36, -0.08], [0.56, 0.05], [0.84, -0.06], [1, 0]), call: says('happy', 0.4, 0.5), recover: 16,
  },
  twirl: { frames: [[one, 0.14], [F.joy, 1], [F.glad, 0.3]], away: [[0.12, 0.34], [0.56, 0.78]], lift: sum(leap(0.08, 0.42, 7), leap(0.46, 0.8, 6)), call: says('happy', 0.3), recover: 18 },

  // Shy
  peek: { frames: breaths(0.24, 2), behind: [[0.04, 0.5]], dx: visit(-4, 0.12, 0.62), squash: visit(-0.04, 0.12, 0.7), lean: keys([0, 0], [0.52, 0], [0.66, 0.06], [0.86, 0.06], [1, 0]), call: says('curious', 0.2, 0.6), recover: 14 },
  shrink: { frames: [[F.sad, 1.5], [one, 0.3]], squash: visit(-0.05, 0.2), dx: visit(-3, 0.2), recover: 16 },
  fidget: { frames: breaths(0.17, 2), lean: sway(0.028, 3), dx: sway(0.9, 3), recover: 10 },

  // Curious
  inspect: { frames: [[F.sniff, 0.34], [one, 0.2], [F.sniff, 0.3], [three, 0.26]], beats: [2, 3], dx: visit(3, 0.3, 0.75), lean: visit(0.045, 0.25), call: says('curious', 0.4), recover: 10 },
  tilt: { frames: [[one, 0.3], [two, 0.5], [F.blink, 0.12], [three, 0.5], [four, 0.4]], lean: visit(-0.09, 0.2, 0.75), sign: shows('huh', 0.28), call: says('curious', 0.45), recover: 12 },
  tiptoe: { frames: breaths(0.3), squash: visit(0.06), lift: visit(1.5), away: [[0.48, 0.74]], recover: 14 },

  // Sleepy
  yawn: { frames: [[F.blink, 0.36], [F.glad, 1], [F.blink, 0.5]], squash: keys([0, 0], [0.2, -0.03], [0.52, 0.06], [0.82, -0.04], [1, 0]), lean: visit(-0.05, 0.4, 0.65), call: says('sleepy', 0.6), calm: true, recover: 15 },
  nod: { frames: [[one, 0.5], [F.blink, 0.95], [one, 0.14], [two, 0.6]], lean: keys([0, 0], [0.62, 0.08], [0.72, -0.01], [1, 0]), squash: keys([0, 0], [0.62, -0.05], [0.72, 0.03], [1, 0]), recover: 12 },

  // Mischievous
  sneak: { frames: [[one, 2.4]], strides: true, dx: keys([0, 0], [0.4, 12], [0.56, 12], [1, 0]), squash: around(-0.06, swell(0.02, 3)), recover: 16 },
  snicker: { frames: [[F.glad, 0.15], [one, 0.1]], beats: [4, 7], away: [[0, 1]], lift: swell(1.3), call: says('happy', 0.3), recover: 14 },
  feint: { frames: [[F.windup, 0.36], [F.strike, 0.16], [F.follow, 0.18], [one, 0.2], [F.glad, 0.7]], dx: keys([0, 0], [0.22, -3], [0.36, 8], [0.48, 8], [0.66, 0], [1, 0]), away: [[0.66, 1]], recover: 16 },

  // Protective
  guard: { frames: breaths(0.45), squash: visit(0.03, 0.15, 0.9), dx: visit(2, 0.15, 0.9), calm: true, recover: 8 },
  scan: { frames: breaths(0.3, 2), away: [[0.2, 0.46]], squash: visit(0.02, 0.1, 0.9), calm: true, recover: 9 },
  stamp: { frames: [[two, 0.2], [F.windup, 0.22], [one, 0.14]], beats: [2, 3], lift: leap(0.08, 0.62, 4), squash: keys([0, 0], [0.32, 0.03], [0.72, -0.06], [1, 0]), sign: shows('puff', 0.66), call: says('attack', 0.15), recover: 18 },

  // Affectionate
  nuzzle: { frames: [[F.glad, 1.7], [one, 0.24]], lean: sum(visit(0.09), during(0.2, 0.85, sway(0.02, 3))), dx: visit(3), sign: shows('heart', 0.4), call: says('happy', 0.35), recover: 11 },
  wiggle: { frames: [[F.joy, 0.22], [F.glad, 0.22]], beats: [2, 4], lean: sway(0.05), dx: sway(1.6), recover: 12 },
  gaze: { frames: breaths(0.3), lean: visit(0.03), squash: visit(0.02), sign: shows('heart', 0.5), calm: true, recover: 14 },

  // How it feels today
  beg: { frames: [[F.sniff, 0.4], [one, 0.2], [two, 0.24], [F.sniff, 0.4], [F.blink, 0.12], [one, 0.4]], lift: leap(0.24, 0.42, 3), lean: visit(0.04), sign: shows('dots', 0.2), call: says('curious', 0.35), recover: 12 },
  strut: { frames: [[one, 2.6]], strides: true, dx: keys([0, 0], [0.4, 9], [0.52, 9], [1, 0]), squash: around(0.04, swell(0.01, 4)), recover: 14 },
  tremble: { frames: [[F.sad, 1.5]], dx: sway(0.7, 12), squash: visit(-0.04), recover: 12 },
  hum: { frames: breaths(0.25), lean: sway(0.035), sign: shows('note', 0.4), call: says('idle', 0.3), recover: 13 },

  // The one move nobody else has
  own: { frames: [[F.move, 0.36], [F.moveHigh, 0.85], [F.move, 0.3], [one, 0.2]], squash: keys([0, 0], [0.2, -0.03], [0.45, 0.03], [1, 0]), call: says('idle', 0.5), calm: true, recover: 20 },

  // Habits of single families, see habits.ts
  polish: { frames: [[F.blink, 0.5], [two, 0.34], [three, 0.34], [F.blink, 0.5], [four, 0.4]], dx: sway(1.2, 4), lean: sway(0.03, 4), sign: shows('gleam', 0.5), recover: 14 },
  whistle: { frames: [[F.cast, 1.4], [one, 0.26], [three, 0.26], [four, 0.26]], dx: during(0, 0.62, sway(0.6, 11)), squash: visit(0.03, 0.12, 0.6), sign: shows('steam', 0.12, 0.3, 0.48), call: says('idle', 0.4), recover: 14 },
  box: {
    frames: [[F.windup, 0.3], [F.strike, 0.18], [F.follow, 0.2], [F.windup, 0.2], [F.strike, 0.2], [one, 0.14], [three, 0.16], [two, 0.16]],
    dx: keys([0, 0], [0.18, -2], [0.3, 5], [0.42, 4], [0.54, 1], [0.66, 6], [0.8, 2], [1, 0]), lean: keys([0, 0], [0.3, 0.05], [0.5, 0], [0.66, 0.06], [1, 0]), call: says('attack', 0.2, 0.3), recover: 12,
  },
  sing: { frames: [[F.cast, 0.95], [two, 0.22], [four, 0.22]], beats: [2, 3], lean: sway(0.045), squash: swell(0.03, 2), sign: shows('note', 0.3), call: says('idle', 0.6), recover: 16 },
  bow: { frames: [[one, 0.3], [F.blink, 0.85], [two, 0.4]], lean: visit(0.17, 0.32, 0.66), squash: visit(-0.09, 0.32, 0.66), recover: 14 },
  watch: { frames: breaths(0.4), away: [[0.5, 0.96]], squash: visit(0.02), calm: true, recover: 8 },
  glow: { frames: [[F.cast, 1.2], [one, 0.26], [two, 0.26], [three, 0.26]], lift: swell(2), sign: shows('gleam', 0.35), recover: 12 },
  puff: { frames: [[F.windup, 1.4], [F.cast, 0.5], [one, 0.5]], grow: keys([0, 0], [0.56, 0.08], [0.7, -0.02], [1, 0]), dx: keys([0, 0], [0.58, 0], [0.7, -2], [1, 0]), sign: shows('puff', 0.62, 0.7), recover: 14 },
  splash: { frames: [[two, 0.2], [F.joy, 0.28], [one, 0.14]], beats: [2, 4], lift: leap(0.12, 0.8, 9), squash: landing(0.07, 0.12, 0.8), recover: 12 },
  still: { frames: breaths(0.55), squash: swell(0.012), calm: true, recover: 6 },
  dash: { frames: [[one, 1.5]], beats: [1, 2], strides: true, dx: sway(15), lift: sum(leap(0, 0.22, 4), leap(0.28, 0.5, 4), leap(0.52, 0.74, 4), leap(0.78, 1, 4)), recover: 14 },

  // Waiting in a fight
  bob: { frames: breaths(0.09), beats: [3, 6], lift: leap(0.12, 0.72, 5), squash: landing(0.04, 0.12, 0.72), recover: 5 },
  flinch: { frames: [[F.hurt, 0.16], [F.sad, 0.5], [F.blink, 0.2], [one, 0.3]], dx: keys([0, 0], [0.16, -6], [0.55, -5], [1, 0]), squash: visit(-0.04, 0.15, 0.6), recover: 9 },
  stepUp: { frames: [[F.windup, 0.3], ...breaths(0.26), [one, 0.3]], dx: visit(8, 0.16, 0.84), lift: sum(leap(0.02, 0.16, 3), leap(0.84, 0.98, 3)), squash: visit(0.04, 0.2), sign: shows('oh', 0.14), goes: 'front', recover: 8 },
  pant: { frames: [[F.sad, 0.32], [one, 0.3]], beats: [3, 6], squash: sway(0.022), grow: swell(0.012), sign: shows('drop', 0.6), recover: 2 },
  sizeUp: { frames: breaths(0.2), lean: visit(0.05), dx: visit(3), recover: 8 },
  beckon: { frames: [[one, 0.2], [F.joy, 0.3], [F.glad, 0.24], [F.joy, 0.3], [one, 0.2]], lean: sway(0.04, 2), dx: visit(3), recover: 12 },

  // Answers
  adore: { frames: [[F.windup, 0.08], [F.joy, 0.38], [F.glad, 0.14]], beats: [2, 2], lift: leap(0.12, 0.8, 13), squash: landing(0.08, 0.12, 0.8), sign: shows('heart', 0.2, 0.62), call: says('happy', 1, 0.1) },
  pleased: { frames: [[one, 0.1], [F.glad, 0.56], [two, 0.2]], lift: leap(0.12, 0.6, 5), sign: shows('note', 0.4), call: says('happy', 0.7) },
  blush: { frames: [[F.glad, 0.6], [one, 0.24], [F.blink, 0.3], [two, 0.5]], away: [[0, 0.62]], squash: visit(-0.05), lean: visit(-0.03), sign: shows('heart', 0.72), call: says('curious', 0.4, 0.6) },
  sigh: { frames: [[one, 0.4], [F.blink, 0.9], [F.rest, 1]], squash: keys([0, 0], [0.22, 0.03], [0.5, -0.04], [1, 0]), away: [[0.56, 1]], sign: shows('dots', 0.3), call: says('sleepy', 0.25) },
  refuse: { frames: [[F.hurt, 0.32], [F.sad, 1.3]], dx: sum(keys([0, 0], [0.16, -8], [0.8, -8], [1, 0]), during(0.24, 0.72, sway(1.4, 3))), squash: visit(-0.05, 0.16), sign: shows('gloom', 0.2), call: says('hurt', 0.8), goes: 'back' },
  turnBack: { frames: breaths(0.28), behind: [[0, 0.92]], squash: visit(-0.03, 0.15, 0.9) },
  munch: { frames: [[F.sniff, 0.34], [F.chew, 0.16], [F.sniff, 0.14], [F.chew, 0.16], [F.sniff, 0.14], [F.chew, 0.2], [F.glad, 0.6]], lean: visit(0.05, 0.15, 0.65), sign: shows('heart', 0.8), call: says('happy', 0.6, 0.78) },
  leanIn: { frames: [[F.glad, 1.9]], lean: sum(visit(0.1, 0.2), during(0.2, 0.85, sway(0.025, 3))), squash: visit(-0.04), sign: shows('heart', 0.3, 0.7), call: says('happy', 0.7) },
  romp: { frames: [[one, 2]], strides: true, dx: keys([0, 0], [0.26, 16], [0.72, -14], [1, 0]), lift: sum(leap(0.02, 0.22, 6), leap(0.3, 0.5, 7), leap(0.5, 0.68, 6), leap(0.76, 0.98, 5)), sign: shows('note', 0.4), call: says('happy', 0.8) },
  listen: {
    frames: [[one, 0.3], [two, 0.5], [F.blink, 0.12], [three, 0.5], [four, 0.5], [F.blink, 0.12], [two, 0.36]],
    lean: keys([0, 0], [0.15, -0.075], [0.44, -0.075], [0.6, 0.06], [0.85, 0.06], [1, 0]), sign: shows('dots', 0.3), call: says('curious', 0.5, 0.6), calm: true,
  },
  flop: { frames: [[F.rest, 1], [F.asleep, 1.2], [F.rest, 0.5]], posture: 'down', squash: visit(-0.03), sign: shows('sleep', 0.55), call: says('sleepy', 0.7), calm: true },
  receive: { frames: [[two, 0.2], [F.sniff, 0.66], [F.joy, 0.5], [F.glad, 0.4]], lean: visit(0.04, 0.2, 0.45), lift: leap(0.5, 0.78, 9), sign: shows('heart', 0.72), call: says('happy', 0.8, 0.5) },
  drill: { frames: [[F.windup, 0.26], [F.strike, 0.16], [F.follow, 0.18], [F.windup, 0.22], [F.strike, 0.16], [F.follow, 0.2], [one, 0.2]], dx: keys([0, 0], [0.16, -3], [0.28, 6], [0.46, 0], [0.56, -2], [0.7, 7], [1, 0]), sign: shows('puff', 0.3, 0.72), call: says('attack', 0.7, 0.24) },
  wince: { frames: [[F.hurt, 0.36], [F.sad, 0.5], [one, 0.2]], dx: keys([0, 0], [0.16, -7], [0.6, -5], [1, 0]), lean: visit(-0.05, 0.16, 0.6), call: says('hurt', 1, 0.02) },
  swellUp: {
    frames: [[F.windup, 0.5], [F.cast, 0.42], [F.joy, 0.6], [F.glad, 0.34]], firm: true, grow: keys([0, 0], [0.26, -0.06], [0.46, 0.1], [0.8, 0.03], [1, 0]),
    lift: leap(0.3, 0.76, 12), sign: shows('spark', 0.3, 0.5, 0.7), call: says('grow', 1, 0.24),
  },
  gather: { frames: [[F.windup, 0.9], [F.blink, 0.8], [F.windup, 0.5], [F.cast, 0.9]], firm: true, dx: during(0, 0.62, sway(0.8, 14)), grow: keys([0, 0], [0.3, -0.06], [0.45, 0.02], [0.62, -0.06], [0.82, 0.09], [1, 0]), sign: shows('gleam', 0.2, 0.5, 0.8), call: says('grow', 1, 0.7) },
  hello: { frames: [[one, 0.1], [F.joy, 0.42], [F.glad, 0.2], [F.joy, 0.3]], lift: leap(0.08, 0.5, 9), squash: landing(0.06, 0.08, 0.5), sign: shows('heart', 0.5), call: says('happy', 0.8, 0.1) },
  rush: { frames: [[two, 0.12], [F.joy, 0.2], [one, 0.08]], beats: [3, 3], lift: leap(0.1, 0.84, 7), grow: around(0.05, swell(0.01)), squash: landing(0.05, 0.1, 0.84), goes: 'near', call: says('happy', 1, 0.1) },
  jolt: { frames: [[F.hurt, 0.24], [one, 0.3], [F.blink, 0.1], [two, 0.4]], lift: leap(0, 0.26, 11), dx: keys([0, 0], [0.22, -5], [0.7, -4], [1, 0]), sign: shows('oh', 0.05), call: says('curious', 0.7, 0.05) },
  ask: { frames: [[one, 0.3], [F.sniff, 0.3], [two, 0.3], [F.joy, 0.5], [three, 0.3]], lift: leap(0.5, 0.74, 5), lean: visit(0.05), grow: visit(0.03), sign: shows('dots', 0.2), goes: 'near', call: says('curious', 0.6) },
  cheer: { frames: [[F.windup, 0.1], [F.joy, 0.36], [F.glad, 0.16]], beats: [2, 4], lift: leap(0.14, 0.78, 13), squash: landing(0.08, 0.14, 0.78), sign: shows('spark', 0.4), call: says('happy', 0.7), recover: 6 },
  droop: { frames: [[F.sad, 2.2]], squash: visit(-0.05, 0.2, 0.9), sign: shows('gloom', 0.3), call: says('sleepy', 0.2), calm: true, recover: 6 },

  // Held while a fight is staged
  poised: { frames: [[F.windup, 1]], squash: swell(-0.02), calm: true },
  struck: { frames: [[F.strike, 0.13], [F.follow, 2]], calm: true },
  casting: { frames: [[F.cast, 1]], lift: swell(1.5), calm: true },
  reeling: { frames: [[F.hurt, 1]], calm: true },
  trudge: { frames: [[F.walk[0], 0.24], [F.walk[1], 0.24], [F.walk[2], 0.24], [F.walk[3], 0.24]], squash: swell(-0.03, 2), lean: around(0.02, sway(0.01)), calm: true },
  fallen: { frames: [[F.asleep, 2.4]], posture: 'asleep', calm: true },

  // How the natures put it
  backAway: { frames: breaths(0.19, 2), dx: keys([0, 0], [0.3, -10], [0.74, -10], [1, 0]), lift: sum(during(0, 0.3, swell(2, 3)), during(0.74, 1, swell(1.5, 3))), lean: keys([0, 0], [0.3, -0.03], [0.5, 0.05], [0.72, 0.05], [1, 0]), goes: 'back' },
  snatch: { frames: [[F.windup, 0.14], [F.strike, 0.16], [F.follow, 0.18], [F.glad, 0.26]], dx: keys([0, 0], [0.2, -2], [0.5, 8], [1, 0]), sign: shows('oh', 0.5) },
  runOff: { frames: [[one, 2.8]], strides: true, dx: keys([0, 0], [0.3, -26], [0.6, -26], [1, 0]), lift: sum(leap(0, 0.14, 5), leap(0.15, 0.3, 5), leap(0.62, 0.8, 4), leap(0.8, 0.98, 4)), sign: shows('note', 0.45), goes: 'away' },
  standFront: { frames: [[F.windup, 0.24], ...breaths(0.18), [one, 0.24]], dx: visit(7, 0.16, 0.84), lift: sum(leap(0.02, 0.16, 3), leap(0.86, 0.99, 3)), squash: visit(0.05, 0.2), grow: visit(0.03, 0.2), goes: 'front' },
  salute: { frames: [[F.windup, 0.2], [F.cast, 0.9], [one, 0.3]], squash: visit(0.05, 0.15, 0.8), lean: visit(-0.03, 0.15, 0.8), calm: true },
})

export type ActName = keyof typeof ACTS
export const actOf = (name: ActName): Act => ACTS[name]
export const ACT_NAMES = Object.keys(ACTS) as ActName[]
export const beatOf = ({ frames }: Act) => frames.reduce((sum, [, seconds]) => sum + seconds, 0)

export function frameAt({ frames }: Act, seconds: number): number {
  let left = seconds
  for (const [frame, lasts] of frames) {
    if (left < lasts) return frame
    left -= lasts
  }
  return frames.at(-1)![0]
}
