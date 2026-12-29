import type { Random } from '../engine/dsp.ts'
import { wood } from '../engine/drums.ts'
import { marimba } from '../engine/instruments.ts'
import type { PLANS } from '../names.ts'
import type { Recipe } from './cook.ts'
import { series, squelch, swish, tune } from './foley.ts'
import { clang, hiss, layers, path, run, scatter, thud } from './kit.ts'

/** Bone on a table: it lands, and tips over once. */
const die = (tone: number) =>
  layers(0.2,
    [clang(tone, [[1, 1, 0.022], [1.83, 0.7, 0.014], [3.1, 0.3, 0.008]], 0.06), 1],
    [thud(330, 210, 0.05), 0.4],
    [clang(tone * 1.16, [[1, 0.7, 0.014], [1.9, 0.4, 0.008]], 0.04), 0.45, 0.075])

const chalk = (next: Random) =>
  layers(0.05, [hiss(next, 'band', 2500 + next() * 700, 0.032, { q: 1.8, attack: 0.004 }), 1], [clang(1500, [[1, 1, 0.006]], 0.02), 0.5])

/** Seconds of two turns of the dice, and when one of the two lands. */
export const DICE = { length: 1.2, lands: [0.01, 0.25, 0.6, 0.85] } as const
/** Between two marks of the tally. */
export const TALLY_GAP = 0.045

/** Plans for a team. Nothing is at stake, so all of it is small. */
export const plans: Record<(typeof PLANS)[number], Recipe> = {
  // goes round, so it has no room
  diceRoll: {
    gain: -14.5,
    make: () => series(DICE.length - 0.01, DICE.lands, (i) => die(i % 2 ? 1180 : 1400), (i) => [0.9, 0.75, 1, 0.8][i]!),
  },
  // a dozen marks on a slate
  chalkTally: {
    gain: -18, room: 0.08,
    make: (next) => series(0.7, Array.from({ length: 12 }, (_, i) => i * TALLY_GAP), () => chalk(next), (i) => 0.7 + (i % 3) * 0.12 + i * 0.015),
  },
  // a slip slides under a wooden peg
  lineupKept: {
    gain: -9.5, room: 0.16,
    make: (next) => layers(0.95,
      [swish(next, 0.2, 1100, 2300, 0.6, 1.2), 0.5],
      [layers(0.12, [run(next, wood(), 'd5', 0, 0, 0.1), 1], [thud(230, 130, 0.06), 0.8]), 0.9, 0.17],
      [tune(next, marimba(0.9), 'g4 d5', [0.2, 0.31], 0, 0.95), 0.9]),
  },
  // warm wax gives way, and lets go of the stamp
  waxSeal: {
    gain: -8.5, room: 0.18,
    make: (next) => layers(0.95,
      [thud(210, 96, 0.16), 0.9],
      [squelch(next, 0.24, 900, 340), 0.9, 0.01],
      [run(next, marimba(1), 'd4+a4', 0, 0, 0.8), 0.5, 0.01],
      [hiss(next, 'band', path([0, 900], [0.07, 2400]), 0.07, { attack: 0.03, q: 2 }), 0.35, 0.34],
      [scatter(next, 5, 0.2, 1500, 2600, 0.02), 0.1, 0.38]),
  },
}
