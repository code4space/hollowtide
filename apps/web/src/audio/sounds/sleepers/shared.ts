import { add, drive, osc, seconds, type Curve, type Random } from '../../engine/dsp.ts'
import { brass, handBell } from '../../engine/instruments.ts'
import type { SHARED_SLEEPER_SOUNDS } from '../../names.ts'
import type { Recipe } from '../cook.ts'
import { boom, cry, ease, tune } from '../foley.ts'
import { hiss, layers, path, thud } from '../kit.ts'

/** Felt more than heard. Small speakers get the octave above. */
export const under = (length: number, pitch: Curve, release = 0.6) =>
  ease(drive(osc(osc(seconds(length), 'sine', 40, 1, 0, (t) => pitch(t) / 40), 'sine', 80, 0.35, 0, (t) => pitch(t) / 40), 1.8), 0.06, release)

/** The throat of something very large. `size` 1 is a wreck full of octopus. */
export function giant(next: Random, length: number, size = 1) {
  const pitch = path([0, 41 / size], [length * 0.14, 76 / size], [length * 0.55, 63 / size], [length, 35 / size])
  const mouth = path([0, 210], [length * 0.16, 820], [length * 0.6, 540], [length, 190])
  const out = cry(next, length, pitch, mouth, { breath: 0.35, rough: 0.6, rate: 22 / size })
  add(out, cry(next, length, (t) => pitch(t) * 1.51, (t) => mouth(t) * 1.3, { wave: 'pulse', breath: 0.1, rough: 0.7, rate: 31 / size }), 0.45)
  add(out, under(length, path([0, 52 / size], [length * 0.3, 36 / size], [length, 27 / size]), length * 0.5), 0.8)
  return ease(drive(out, 2.4), 0.05, length * 0.35)
}

/** The same three notes whenever a raised blow comes to nothing. Every `stopped` sound has them. */
export const relief = (next: Random) => tune(next, handBell(0.9), 'd5 a5 d6+f#6', [0, 0.09, 0.2], 0.3, 1.1, (i) => 0.7 + i * 0.15)

export const shared: Record<(typeof SHARED_SLEEPER_SOUNDS)[number], Recipe> = {
  // something is raised: a horn, and your own heart
  sleeperTell: {
    gain: 0, room: 0.35,
    make: (next) => layers(1.4,
      [ease(tune(next, brass(620), 'd2+a2 d#2+a2', [0, 0.5], 0.75, 1.4), 0.08, 0.5), 1],
      [thud(92, 40, 0.3), 0.9, 0.05], [thud(84, 38, 0.3), 0.6, 0.27], [thud(92, 40, 0.3), 1, 0.75], [thud(84, 38, 0.3), 0.7, 0.97],
      [hiss(next, 'low', path([0, 200], [1.2, 900]), 1.3, { attack: 0.9 }), 0.35]),
  },
  // it comes to nothing
  sleeperAnswered: {
    gain: 1, room: 0.3,
    make: (next) => layers(1.3, [relief(next), 1.1, 0.12], [boom(next, 0.5, { from: 130, to: 46, dirt: 0.5 }), 0.7]),
  },
}
