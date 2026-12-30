import { drive, gainCurve, osc, seconds, TAU, type Random } from '../engine/dsp.ts'
import { crash, snare, taiko, wood } from '../engine/drums.ts'
import { anvil, bowed, brass, celesta, chime, choir, glass, handBell, marimba, musicBox, pad, pulse, towerBell, type Instrument } from '../engine/instruments.ts'
import type { CAPTAIN } from '../names.ts'
import type { Recipe } from './cook.ts'
import { boom, breaker, creak, ease, grow, hoof, plop, series, shing, swish, tune } from './foley.ts'
import { bubbles, harp, hiss, layers, path, reversed, run, scatter, sweep, swell, thud } from './kit.ts'

// c, d, g and a are at home in every battle key
const CALL = 0.34

/** Two strokes on the ship's bell over a short horn: the captain speaks. */
const call = (next: Random) =>
  layers(0.75,
    [tune(next, handBell(0.45), 'd5 d5', [0, 0.13], 0, 0.75, (i) => 0.8 + i * 0.2), 0.75],
    [tune(next, brass(1900), 'd3+a3 d3+a3+d4', [0, 0.13], 0.09, 0.5), 0.6])

const command = (gain: number, length: number, tail: (next: Random) => Float32Array): Recipe => ({
  gain, room: 0.18,
  make: (next) => layers(CALL + length, [call(next)], [tail(next), 1, CALL]),
})

/** The step a chain has reached, and the note it was waiting for. */
const link = (gain: number, step: number, notes: string): Recipe => ({
  gain, room: 0.16,
  make: (next) => layers(0.6,
    [run(next, marimba(0.7), notes, 0.055, 0.05, 0.6), 0.9],
    [run(next, celesta(0.6), notes, 0.055, 0.05, 0.6), 0.25 + step * 0.12],
    ...(step > 1 ? [[run(next, pulse(2200 + step * 500), notes.split(' ').at(-1)!, 0, 0.09, 0.4), 0.35, 0.055 * step] as const] : []),
    ...(step > 2 ? [[scatter(next, 16, 0.35, 3200, 7600, 0.05), 0.35, 0.16] as const, [thud(150, 60, 0.2), 0.9, 0.16] as const] : [])),
})

const feet = (next: Random, times: readonly number[], length: number) => series(length, times, () => hoof(next, 1.2))

const stack = (next: Random, sound: Instrument, notes: string, gate: number, length: number) => run(next, sound, notes, 0, gate, length)

export const captain: Record<(typeof CAPTAIN)[number], Recipe> = {
  command: command(-4.5, 0.25, () => layers(0.25, [thud(150, 70, 0.16), 0.7])),
  // forward, at a march
  commandPress: command(-4, 0.62, (next) => layers(0.62,
    [tune(next, brass(3000), 'd4 g4 a4 d5', [0, 0.11, 0.22, 0.33], 0.07, 0.62, (i) => 0.8 + i * 0.12), 0.75],
    [tune(next, snare(), 'c4 c4 c4 c4 c4', [0, 0.055, 0.11, 0.22, 0.33], 0, 0.6), 0.45])),
  // shields down, side by side
  commandBrace: command(-1.5, 0.6, (next) => layers(0.6,
    ...[0, 0.14].map((at, i) => [layers(0.4, [stack(next, anvil(0.5), i ? 'd3+a3' : 'g3', 0, 0.4), 0.8], [thud(150, 58, 0.24), 1.2], [hiss(next, 'band', 1400, 0.04), 0.8]), 0.8 + i * 0.3, at] as const))),
  // cool water, warm hands
  commandMend: command(-6.5, 0.8, (next) => layers(0.8,
    [tune(next, harp(), 'g4 a4 d5 g5', [0, 0.07, 0.14, 0.21], 0.4, 0.8), 0.9],
    [ease(tune(next, choir('oo', 0.08), 'd4+g4', [0], 0.45, 0.8), 0.1, 0.3), 0.5],
    [plop(700, 0.14), 0.5, 0.3])),
  // a thin blade and a high note
  commandGap: command(-5, 0.6, (next) => layers(0.6,
    [grow(run(next, bowed(2600), 'a4', 0, 0.12, 0.17), 1), 0.6],
    [shing(next, 1760, 0.4), 0.8, 0.17],
    [run(next, celesta(0.7), 'd6 a6', 0.06, 0, 0.42), 0.7, 0.18])),
  // the big one, close by
  commandToll: command(-1, 1.1, (next) => layers(1.1,
    [run(next, towerBell(0.9), 'd3', 0, 0, 1.1), 1.5],
    [run(next, towerBell(0.5), 'd4', 0, 0, 1.1), 0.6],
    [thud(160, 62, 0.2), 0.8])),
  // one beat, another, and it stands
  commandNotYet: command(1, 1, (next) => layers(1,
    [series(0.5, [0, 0.14, 0.36], () => layers(0.16, [thud(105, 52, 0.15), 1.4], [thud(210, 104, 0.08), 0.7]), (i) => [0.7, 0.5, 1][i]!), 1],
    [grow(tune(next, brass(1500), 'd3+a3', [0], 0.32, 0.4), 1.4), 0.7],
    [tune(next, brass(2700), 'd4+a4+d5', [0.38], 0.3, 1), 0.75],
    [tune(next, handBell(0.8), 'd6', [0.38], 0, 1), 0.4])),
  // everybody up, everybody at once
  commandAllHands: command(-1, 0.95, (next) => layers(0.95,
    [tune(next, handBell(0.3), 'd5 d5 d5 d5 d5 d5', [0, 0.07, 0.14, 0.21, 0.28, 0.35], 0, 0.6), 0.6],
    [feet(next, [0.02, 0.09, 0.13, 0.2, 0.26, 0.31, 0.37], 0.5), 0.7],
    [boom(next, 0.4, { from: 190, to: 58 }), 1.1, 0.48],
    [tune(next, brass(3000), 'd3+a3+d4+g4+a4', [0.48], 0.12, 0.95), 0.7])),
  // the boom swings over, the sail fills
  commandComeAbout: command(-3, 0.85, (next) => layers(0.85,
    [creak(next, 0.24, path([0, 30], [0.24, 60]), path([0, 380], [0.24, 620]), 0.05), 0.8],
    [swish(next, 0.4, 500, 2400, 0.75, 1.3), 1.4, 0.04],
    [layers(0.2, [hiss(next, 'low', 1300, 0.12, { attack: 0.004 }), 1.4], [thud(180, 80, 0.14), 1]), 1, 0.34],
    [tune(next, pulse(2600), 'a4 g4 d4 g4 d5', [0, 0.08, 0.16, 0.27, 0.38], 0.06, 0.8), 0.6])),
  // it draws back, and comes in
  commandTurnTide: command(-4, 1.15, (next) => layers(1.15,
    [breaker(next, 1.1, 0.5, 0.9), 1.1],
    [reversed(run(next, harp(), 'd4 g4 a4', 0.05, 0.1, 0.42)), 0.6],
    [tune(next, brass(2500), 'd4 g4 a4+d5', [0.42, 0.55, 0.68], 0.12, 1.1), 0.7],
    [run(next, chime(0.8), 'd6', 0, 0, 0.45), 0.35, 0.68])),

  resolve: { gain: -14, make: (next) => run(next, celesta(0.4), 'd6 g6', 0.045, 0.02, 0.26) },
  // g, then a, then d on top: one climbing line
  chain2: link(-5.5, 1, 'd5 g5'), chain3: link(-5, 2, 'd5 g5 a5'), chain4: link(-3, 3, 'd5 g5 a5 d6'),

  summonIn: {
    gain: -4.5, room: 0.2,
    make: (next) => layers(0.7,
      [gainCurve(sweep('sine', 210, 900, 0.3, 0.03), (t) => 0.6 + 0.4 * Math.sin(TAU * 21 * t)), 0.6],
      [plop(620, 0.12), 0.9, 0.2],
      [tune(next, musicBox(), 'd5 g5 a5 d6', [0.2, 0.27, 0.34, 0.41], 0.1, 0.7), 0.9]),
  },
  summonAct: { gain: -11.5, room: 0.08, make: (next) => layers(0.3, [run(next, musicBox(), 'a5 d6', 0.06, 0.05, 0.3), 1], [run(next, wood(), 'd6', 0, 0, 0.05), 0.4]) },
  summonOut: {
    gain: -12.5, room: 0.12,
    make: (next) => layers(0.5,
      [tune(next, musicBox(), 'a5 g5 d5', [0, 0.1, 0.23], 0.05, 0.5, (i) => 1 - i * 0.2), 0.9],
      [swell(hiss(next, 'band', path([0, 1700], [0.18, 700]), 0.18, { hold: 0.18 }), 0.04), 0.7, 0.28]),
  },
  // breath, heartbeat, and light
  revive: {
    gain: -2, room: 0.35,
    make: (next) => layers(1.25,
      [grow(hiss(next, 'band', path([0, 500], [0.4, 2300]), 0.4, { hold: 0.4, q: 1.6 }), 1.2), 0.8],
      [series(0.5, [0.06, 0.2], () => thud(110, 54, 0.16), (i) => 0.9 - i * 0.25), 1.2],
      [tune(next, harp(), 'd4 g4 a4 d5 g5 a5', [0.24, 0.3, 0.36, 0.42, 0.48, 0.54], 0.5, 1.2), 0.8],
      [ease(tune(next, choir('ah', 0.12), 'd4+a4+d5', [0], 0.5, 0.8), 0.08, 0.3), 0.75, 0.42],
      [tune(next, handBell(0.9), 'd6', [0.6], 0, 1.25), 0.45]),
  },
  // the wave stands and waits for a word
  waveFull: {
    gain: -6.5, room: 0.28,
    make: (next) => layers(0.95,
      [breaker(next, 0.9, 0.42, 0.7), 0.8],
      [grow(tune(next, pad(1400, 0.05), 'd4+a4', [0], 0.38, 0.45), 1.6), 0.6],
      [tune(next, handBell(0.8), 'g5 a5 d6', [0.3, 0.38, 0.46], 0, 0.95), 0.75]),
  },
  // one drum, a drawn breath, and the air holds still
  ultCall: {
    gain: -0.5, room: 0.28,
    make: (next) => layers(0.8,
      [run(next, taiko(), 'd3', 0, 0, 0.3), 1.2],
      [grow(reversed(run(next, crash(), 'c4', 0, 0, 0.52)), 0.6), 0.5, 0.12],
      [grow(tune(next, brass(2600), 'd4+a4', [0], 0.5, 0.52), 1.6), 0.7, 0.12],
      [run(next, glass(0.005), 'd6', 0, 0.02, 0.16), 0.5, 0.64]),
  },
  ultRise: {
    gain: -7, room: 0.15,
    make: (next) => layers(0.7,
      [grow(drive(osc(seconds(0.7), 'saw', 73.4, 1, 0, path([0, 1], [0.7, 2])), 3), 1.4), 0.4],
      [grow(hiss(next, 'band', path([0, 500], [0.7, 4600]), 0.7, { hold: 0.7 }), 1.6), 1],
      [tune(next, pulse(2400), 'd4 g4 a4 d5 g5', [0, 0.17, 0.32, 0.45, 0.56], 0.08, 0.7, (i) => 0.5 + i * 0.12), 0.5]),
  },
  ultStrike: {
    gain: 4.5, room: 0.28,
    make: (next) => layers(1.15,
      [boom(next, 0.9, { from: 170, to: 40 }), 1.2],
      [tune(next, brass(3000), 'd3+a3+d4+a4', [0], 0.45, 1.1), 0.8],
      [run(next, crash(), 'c4', 0, 0, 1), 0.3],
      [bubbles(next, 4, 0.5, 300, 800), 0.2, 0.4]),
  },
}
