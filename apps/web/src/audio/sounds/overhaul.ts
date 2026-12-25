import type { CAPTAIN, DEFEATS, INTERFACE, SHORE } from '../names.ts'
import { chime, glass, handBell, marimba, musicBox, pulse } from '../engine/instruments.ts'
import { wood } from '../engine/drums.ts'
import type { Recipe } from './cook.ts'
import { bubbles, hiss, layers, path, run, scatter, sweep, thud } from './kit.ts'

type Name = (typeof INTERFACE | typeof CAPTAIN | typeof SHORE | typeof DEFEATS)[number]

const link = (notes: string): Recipe => ({ gain: -8, room: 0.15, make: (next) => run(next, marimba(0.5), notes, 0.05, 0.1, 0.35) })

const command = (tail: string): Recipe => ({ gain: -4, room: 0.3, make: (next) => layers(1, [run(next, handBell(0.9), 'd5 a5', 0.1, 0.3, 0.8)], [run(next, marimba(0.7), tail, 0.09, 0.1, 0.6), 0.8, 0.25]) })
const commands = {
  commandPress: command('d5 f#5 a5'), commandBrace: command('d4 d4'), commandMend: command('g5 b5 d6'), commandGap: command('a5 e6'),
  commandToll: command('d4 a3'), commandNotYet: command('d4 a4 d5 a5'), commandAllHands: command('d5 d5 d5'), commandComeAbout: command('a5 g5 e5 a5'),
  commandTurnTide: command('d4 g4 a4 e4'),
}

export const overhaul: Record<Name, Recipe> = {
  hover: { gain: -12, make: (next) => run(next, wood(), 'd6', 0, 0, 0.05) },
  press: { gain: -13, make: (next) => layers(0.12, [run(next, wood(), 'g5', 0, 0, 0.08)], [thud(160, 90, 0.08), 0.5]) },
  open: { gain: -13, make: (next) => layers(0.24, [hiss(next, 'band', path([0, 800], [0.2, 2600]), 0.22, { attack: 0.08 })], [run(next, wood(), 'a5', 0, 0, 0.08), 0.5, 0.14]) },
  shut: { gain: -14, make: (next) => layers(0.2, [hiss(next, 'band', path([0, 2400], [0.18, 700]), 0.18)], [thud(140, 80, 0.08), 0.6, 0.1]) },
  unlock: { gain: -5, room: 0.35, make: (next) => layers(1.2, [run(next, wood(), 'c5 g4', 0.12, 0, 0.3), 0.8], [run(next, handBell(0.9), 'd5 a5 d6', 0.09, 0.4, 0.9), 0.8, 0.26]) },
  teamIn: { gain: -9, make: (next) => run(next, marimba(0.5), 'd5 a5', 0.05, 0.1, 0.3) },
  teamOut: { gain: -11, make: (next) => run(next, marimba(0.5), 'a5 d5', 0.05, 0.1, 0.3) },
  sortTurn: { gain: -13, make: (next) => run(next, wood(), 'c6 e6 g6', 0.035, 0, 0.16) },

  command: { gain: -4, room: 0.3, make: (next) => layers(0.9, [run(next, handBell(0.9), 'd5 a5', 0.1, 0.3, 0.8)], [thud(130, 60, 0.2), 0.6]) },
  ...commands,
  resolve: { gain: -15, make: (next) => run(next, glass(0.05), 'a5', 0, 0.1, 0.3) },
  chain2: link('d5 g5'), chain3: link('e5 a5 d6'), chain4: link('g5 b5 e6 g6'),
  summonIn: { gain: -6, room: 0.25, make: (next) => layers(0.7, [sweep('sine', 260, 900, 0.4, 0.1), 0.5], [run(next, musicBox(), 'd5 f#5 a5', 0.07, 0.2, 0.6), 0.9, 0.12]) },
  summonAct: { gain: -10, make: (next) => run(next, musicBox(), 'a5 f#5', 0.06, 0.1, 0.35) },
  summonOut: { gain: -12, make: (next) => run(next, musicBox(), 'f#5 d5', 0.08, 0.1, 0.4) },
  revive: { gain: -4, room: 0.4, make: (next) => layers(1.2, [sweep('sine', 180, 720, 0.6, 0.2), 0.4], [run(next, handBell(0.9), 'd5 f#5 a5 d6', 0.08, 0.4, 1), 0.8, 0.25]) },
  waveFull: { gain: -7, room: 0.3, make: (next) => layers(0.9, [hiss(next, 'low', path([0, 400], [0.5, 2600]), 0.6, { attack: 0.4 }), 0.6], [run(next, chime(1), 'a5 d6', 0.09, 0.2, 0.7), 0.7, 0.3]) },
  ultCall: { gain: -4, room: 0.3, make: (next) => layers(0.8, [thud(90, 40, 0.5)], [run(next, pulse(2400), 'd4 a4', 0.09, 0.3, 0.6), 0.6, 0.05]) },
  ultRise: { gain: -7, room: 0.2, make: (next) => layers(0.7, [sweep('saw', 80, 480, 0.6, 0.4), 0.4], [hiss(next, 'band', path([0, 500], [0.6, 5000]), 0.6, { attack: 0.5 }), 0.7]) },

  ultStrike: { gain: 0, room: 0.3, make: (next) => layers(1.1, [thud(150, 40, 0.8)], [hiss(next, 'low', path([0, 3200], [0.6, 300]), 0.7), 0.8], [run(next, pulse(2400), 'd3+a3+d4', 0, 0.4, 0.9), 0.6]) },

  baitDown: { gain: -10, make: (next) => layers(0.4, [thud(200, 90, 0.1)], [bubbles(next, 3, 0.3, 400, 900), 0.5, 0.05]) },
  ringNear: { gain: -20, make: (next) => run(next, glass(0.03), 'a5', 0, 0.05, 0.25) },
  ringPerfect: { gain: -6, room: 0.2, make: (next) => run(next, chime(1), 'a5 e6', 0.03, 0.2, 0.6) },
  ringGood: { gain: -9, make: (next) => run(next, marimba(0.5), 'e5', 0, 0.1, 0.3) },
  ringMiss: { gain: -12, make: (next) => layers(0.2, [thud(120, 70, 0.12)], [run(next, wood(), 'c5', 0, 0, 0.08), 0.5]) },
  ringStartle: { gain: -7, make: (next) => layers(0.35, [sweep('square', 700, 1300, 0.12), 0.3], [hiss(next, 'band', 2200, 0.2), 0.8]) },
  lure: { gain: -9, room: 0.1, make: (next) => layers(0.6, [scatter(next, 14, 0.5, 700, 2600, 0.05), 0.7], [bubbles(next, 5, 0.5, 400, 1000), 0.6]) },
  slipAway: { gain: -7, room: 0.2, make: (next) => layers(0.7, [hiss(next, 'band', path([0, 1800], [0.5, 500]), 0.5)], [run(next, marimba(0.4), 'a5 e5 c5', 0.09, 0.1, 0.5), 0.7, 0.05]) },
  trailFound: { gain: -8, room: 0.25, make: (next) => run(next, musicBox(), 'e5 g5 e5 b5', 0.08, 0.2, 0.8) },

  defeatDissolve: { gain: -5, room: 0.2, make: (next) => layers(0.9, [bubbles(next, 14, 0.8, 300, 1100)], [hiss(next, 'low', path([0, 2400], [0.8, 300]), 0.8), 0.8]) },
  defeatBurnOut: { gain: -6, make: (next) => layers(0.9, [hiss(next, 'high', 3000, 0.7), 0.6], [sweep('triangle', 260, 70, 0.6), 0.6]) },
  defeatWilt: { gain: -8, room: 0.2, make: (next) => layers(0.9, [run(next, marimba(0.5), 'b4 a4 f#4 d4', 0.12, 0.1, 0.8)], [hiss(next, 'band', 1600, 0.5), 0.3, 0.3]) },
  defeatBlowAway: { gain: -7, make: (next) => hiss(next, 'band', path([0, 500], [0.4, 2800], [0.9, 900]), 0.9, { q: 3, attack: 0.25 }) },
  defeatCrumble: { gain: -4, make: (next) => layers(0.9, [scatter(next, 26, 0.8, 300, 1500, 0.07)], [thud(110, 44, 0.4), 0.9, 0.2]) },
  defeatShortOut: { gain: -7, make: (next) => layers(0.8, [scatter(next, 20, 0.5, 1800, 6000, 0.02)], [sweep('saw', 420, 40, 0.6), 0.4]) },
  defeatShatter: { gain: -4, room: 0.3, make: (next) => layers(0.9, [hiss(next, 'high', 2800, 0.16), 0.8], [scatter(next, 34, 0.8, 1600, 7000, 0.14), 0.4]) },
  defeatMelt: { gain: -6, make: (next) => layers(0.9, [bubbles(next, 12, 0.8, 200, 600)], [sweep('triangle', 200, 60, 0.8), 0.5]) },
  defeatFade: { gain: -7, room: 0.5, make: (next) => layers(1.1, [sweep('triangle', 240, 70, 1), 0.7], [run(next, glass(0.1), 'd4+eb4', 0, 0.6, 1), 0.6]) },
  defeatLightOut: { gain: -7, room: 0.4, make: (next) => layers(1, [run(next, handBell(0.6), 'a5 e5 a4', 0.16, 0.2, 0.9)], [hiss(next, 'high', 3000, 0.05), 0.5, 0.5]) },
  defeatDeflate: { gain: -7, make: (next) => layers(0.9, [sweep('square', 620, 120, 0.7), 0.25], [hiss(next, 'band', path([0, 1800], [0.8, 500]), 0.8), 0.9]) },
  defeatTopple: { gain: -4, make: (next) => layers(0.8, [thud(130, 50, 0.4), 1, 0.25], [thud(100, 42, 0.3), 0.6, 0.5], [run(next, wood(), 'c5 g4', 0.14, 0, 0.3), 0.5]) },
  defeatCurlUp: { gain: -8, make: (next) => layers(0.6, [run(next, wood(), 'e5 c5 a4', 0.09, 0, 0.4)], [thud(150, 70, 0.14), 0.7, 0.3]) },
  defeatUnravel: { gain: -9, room: 0.2, make: (next) => layers(0.8, [hiss(next, 'band', path([0, 2600], [0.7, 900]), 0.7, { q: 2 })], [run(next, marimba(0.3), 'd6 b5 g5 e5 c5', 0.08, 0, 0.6), 0.5]) },
}
