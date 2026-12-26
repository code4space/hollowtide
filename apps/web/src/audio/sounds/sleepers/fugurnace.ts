import { drive, type Curve, type Random } from '../../engine/dsp.ts'
import { brass, chime, glass } from '../../engine/instruments.ts'
import type { FURNACE_SOUNDS } from '../../names.ts'
import type { Recipe } from '../cook.ts'
import { boom, creak, cry, ease, fire, gale, grow, gulp, pace, plop, rubble, series, sizzle, smash, swish, thunder, tune, wander } from '../foley.ts'
import { bubbles, clang, hiss, layers, path, reversed, run, scatter, swell, thud } from '../kit.ts'
import { giant, relief, under } from './shared.ts'

const FLIGHT = 1.7

/** Glass that sings because something warm is inside. */
const singing = (freq: number, length: number) =>
  clang(freq, [[1, 1, length], [2.32, 0.55, length * 0.7], [2.35, 0.4, length * 0.7], [4.25, 0.4, length * 0.45], [6.63, 0.2, length * 0.25]], length, 0.006)

/** Air through a throat the size of a kiln. */
const draught = (next: Random, length: number, from: number, to: number) =>
  grow(layers(length, [gale(next, length, path([0, from], [length, to]), 3.4, 0.18), 1.6], [gale(next, length, path([0, from * 2.7], [length, to * 3.1]), 6, 0.1), 0.4]), 1.3)

/** What a balloon says when nobody holds it. */
function flapping(next: Random, length: number, pitch: Curve, rate: number, loud: Curve) {
  const loose = wander(next, 17, 0.86, 1.16)
  const out = cry(next, length, (t) => pitch(t) * loose(t), (t) => pitch(t) * 4.2, { wave: 'pulse', breath: 0.5, rough: 0.92, rate })
  for (let i = 0; i < out.length; i++) out[i] = out[i]! * loud((i / out.length) * length)
  return drive(out, 1.6)
}

export const furnace: Record<(typeof FURNACE_SOUNDS)[number], Recipe> = {
  // a floor that has been a floor for a long time
  furnaceStirs: {
    gain: 0, room: 0.4,
    make: (next) => layers(1.9,
      [under(1.8, path([0, 28], [0.9, 47], [1.8, 33]), 0.7), 0.9],
      [rubble(next, 1.6, 24, { low: 90, high: 520 }), 0.8],
      [creak(next, 1.5, path([0, 7], [1.5, 26]), path([0, 520], [1.5, 760]), 0.05), 0.35, 0.1],
      [fire(next, 1.6, { roar: 340, crackle: 14 }), 0.25, 0.2]),
  },
  // the seam opens, and it has teeth
  furnaceYawns: {
    gain: 2, room: 0.35,
    make: (next) => layers(1.2,
      [ease(cry(next, 1.1, path([0, 44], [0.5, 88], [1.1, 58]), path([0, 170], [0.55, 760], [1.1, 420]), { breath: 0.5, rough: 0.5, rate: 17 }), 0.12, 0.3), 1],
      [rubble(next, 0.9, 16, { low: 140, high: 760 }), 0.6],
      [draught(next, 1.1, 130, 420), 0.6]),
  },
  furnaceBreaks: {
    gain: 5, room: 0.3,
    make: (next) => layers(2,
      [boom(next, 1.2, { from: 165, to: 34, grit: 3, dirt: 1.1 }), 1.2],
      [rubble(next, 1.5, 30, { low: 100, high: 900 }), 0.8, 0.05],
      [fire(next, 1.3, { roar: 760, crackle: 34 }), 0.7, 0.08],
      [smash(next, 0.9, { low: 1300, high: 5200, count: 26 }), 0.4, 0.12]),
  },
  // it roars, remembers, and swallows the rest
  furnaceRoar: {
    gain: 5, room: 0.35,
    make: (next) => layers(2.2,
      [ease(giant(next, 1.15, 0.92), 0.02, 0.08), 1],
      [ease(fire(next, 1.15, { roar: 900, crackle: 30 }), 0.05, 0.1), 0.6],
      [gulp(next, 0.42, 300, 62), 1.3, 1.14],
      [clang(196, [[1, 1, 0.2], [1.8, 0.6, 0.12], [3.1, 0.3, 0.06]], 0.25), 0.5, 1.5],
      [hiss(next, 'band', path([0, 2400], [0.4, 900]), 0.4, { q: 2, attack: 0.05 }), 0.2, 1.62]),
  },
  // a chimney leaves
  furnaceHatOff: {
    gain: 5, room: 0.35,
    make: (next) => layers(2.4,
      [plop(130, 0.24), 1.1],
      [boom(next, 0.9, { from: 180, to: 44, grit: 3, dirt: 0.9 }), 1.1, 0.02],
      [ease(giant(next, 1.5, 0.9), 0.02, 0.4), 0.8, 0.05],
      [ease(cry(next, 1.1, path([0, 320], [0.45, 980], [1.1, 260]), path([0, 900], [0.45, 2300], [1.1, 800]), { wave: 'sine', breath: 0.3 }), 0.05, 0.2), 0.28, 0.1],
      [rubble(next, 0.8, 20, { low: 260, high: 1500 }), 0.9, 1.35],
      [thud(110, 48, 0.3), 0.8, 1.34]),
  },
  // the whole lagoon comes to the boil
  furnaceBoils: {
    gain: 5, room: 0.35,
    make: (next) => layers(2.6,
      [ease(giant(next, 1.7, 0.86), 0.02, 0.5), 0.9],
      [series(1.7, [0, 0.24, 0.42, 0.7, 0.86], (i) => layers(0.8, [boom(next, 0.55, { from: 150 + i * 14, to: 46 + i * 4, dirt: 0.8 }), 1], [swish(next, 0.6, 420, 2300, 0.4, 1.1), 0.9]), (i) => 1 - i * 0.09), 0.9],
      [fire(next, 2.4, { roar: 980, crackle: 46 }), 0.6],
      [bubbles(next, 26, 2.3, 140, 520), 0.5],
      [under(2.4, path([0, 36], [1.2, 58], [2.4, 30]), 0.9), 0.7]),
  },
  // three lumps, still soft
  furnaceSpits: {
    gain: 2, room: 0.15,
    make: (next) => layers(0.8,
      [series(0.5, [0, 0.09, 0.18], (i) => layers(0.3, [plop(230 + i * 44, 0.11), 1], [swish(next, 0.22, 900 + i * 180, 2700, 0.25), 0.8], [thud(170, 74, 0.12), 0.7])), 1],
      [sizzle(next, 0.6, 3000), 0.3, 0.12]),
  },
  // somebody opens a damper as far as it goes
  furnaceDamper: {
    gain: 3, room: 0.25,
    make: (next) => layers(1.3,
      [clang(174, [[1, 0.8, 0.3], [1.52, 0.6, 0.2], [3.4, 0.4, 0.12]], 0.4), 0.6],
      [swell(fire(next, 1.2, { roar: 1300, crackle: 30, flicker: 19 }), 0.28, 1.4, 1.3), 1.3, 0.03],
      [boom(next, 0.7, { from: 140, to: 50, dirt: 0.8 }), 0.8, 0.05],
      [sizzle(next, 0.7, 4200), 0.2, 0.45]),
  },
  // everything goes in: air, light, one hat
  furnaceInhales: {
    gain: 1, room: 0.35,
    make: (next) => layers(1.7,
      [draught(next, 1.45, 110, 640), 1.2],
      [grow(run(next, glass(0.4), 'e4+b4', 0, 1.1, 1.5), 1.5), 0.45, 0.05],
      [creak(next, 1.3, path([0, 8], [1.3, 36]), path([0, 900], [1.3, 1900]), 0.03), 0.22, 0.15],
      [under(1.5, path([0, 30], [1.4, 54]), 0.12), 0.8],
      [ease(tune(next, brass(620), 'd2+a2 d#2+a2', [0, 0.62], 0.7, 1.6), 0.08, 0.4), 0.8],
      [plop(150, 0.1), 0.7, 1.47]),
  },
  // so far, and politely no further
  furnaceHolds: {
    gain: 1, room: 0.25,
    make: (next) => layers(1.2,
      [draught(next, 0.6, 240, 900), 1],
      [grow(creak(next, 1, path([0, 20], [1, 62]), path([0, 1200], [1, 2600]), 0.025), 1.2), 0.6, 0.1],
      [grow(cry(next, 1.05, path([0, 82], [1.05, 164]), path([0, 300], [1.05, 900]), { breath: 0.15, rough: 0.7, rate: 27 }), 1.4), 0.8],
      [ease(singing(1318, 0.5), 0.2, 0.2), 0.25, 0.5]),
  },
  // it could not hold it
  furnaceStorm: {
    gain: 6, room: 0.3,
    make: (next) => layers(2.7,
      [boom(next, 1.1, { from: 175, to: 36, grit: 3, dirt: 1.1 }), 1.1],
      [swell(gale(next, 2.4, path([0, 1500], [0.7, 900], [2.4, 260]), 1.4), 0.25, 1, 1.2), 1.5],
      [ease(giant(next, 1.9, 0.84), 0.02, 0.8), 0.7],
      [series(2, pace(17, 0.085, 1.02, 0.2), (i) => smash(next, 0.32, { low: 1500 + (i % 5) * 260, high: 6400, count: 9 }), (i) => 0.55 + (i % 4) * 0.15), 0.75],
      [scatter(next, 60, 2.3, 1900, 6800, 0.09), 0.3, 0.2],
      [thunder(next, 1.6, { crack: 0.2, deep: 80 }), 0.5, 0.4]),
  },
  // one long moment, in which it knows
  furnaceTaut: {
    gain: 0, room: 0.2,
    make: (next) => layers(0.5,
      [grow(cry(next, 0.46, path([0, 420], [0.46, 1500]), path([0, 1300], [0.46, 3300]), { wave: 'sine', breath: 0.05, rough: 0.5, rate: 38 }), 0.7), 0.8],
      [creak(next, 0.45, path([0, 34], [0.45, 90]), path([0, 1500], [0.45, 3200]), 0.02), 0.7],
      [reversed(ease(singing(880, 0.45), 0.02, 0.1)), 0.3]),
  },
  // the best sound of the fight: a cork, a balloon, a lap of honour
  furnacePop: {
    gain: 7, room: 0.25,
    make: (next) => layers(FLIGHT + 0.2,
      [plop(118, 0.2), 1.4],
      [thud(520, 96, 0.09), 1.3],
      [boom(next, 0.8, { from: 210, to: 38, grit: 3.4, dirt: 1.2, tone: 1900 }), 1.3, 0.012],
      [smash(next, 0.6, { low: 1500, high: 6400, count: 30 }), 0.5, 0.02],
      [flapping(next, 0.36, path([0, 190], [0.36, 330]), 41, path([0, 1], [0.36, 0.25])), 0.9, 0.05],
      // small, behind the kilns
      [flapping(next, 0.76, path([0, 520], [0.38, 610], [0.76, 470]), 52, () => 0.3), 0.8, 0.36],
      [series(0.8, [0.12, 0.24, 0.36, 0.48, 0.6], (i) => layers(0.2, [plop(430 - i * 30, 0.08), 0.8], [thud(190, 90, 0.12), 0.7])), 0.55, 0.32],
      // and past everybody's ears
      [flapping(next, 0.44, path([0, 380], [0.2, 290], [0.44, 150]), 34, path([0, 0.2], [0.2, 1], [0.44, 0.12])), 1.4, 1.08],
      [swish(next, 0.42, 2200, 420, 0.45, 1.1), 1.4, 1.08],
      [cry(next, 0.3, path([0, 900], [0.28, 260]), 1400, { wave: 'sine' }), 0.35, 1.48]),
  },
  furnaceThump: {
    gain: 5, room: 0.3,
    make: (next) => layers(1.8,
      [boom(next, 1.1, { from: 150, to: 32, grit: 3, dirt: 1.1 }), 1.2],
      [rubble(next, 1, 20, { low: 110, high: 620 }), 0.6, 0.04],
      [flapping(next, 0.5, path([0, 120], [0.5, 58]), 21, path([0, 0.7], [0.5, 0.08])), 0.9, 0.18],
      [chimes(next), 0.4, 0.5],
      [relief(next), 1.1, 0.16]),
  },
  // lips, a pipe and a lot of patience
  furnaceBlows: {
    gain: 1, room: 0.25,
    make: (next) => layers(1.2,
      [flapping(next, 0.5, path([0, 84], [0.5, 118]), 26, path([0, 0.3], [0.3, 1], [0.5, 0.5])), 0.6],
      [swell(gale(next, 1, path([0, 240], [0.8, 720], [1, 620]), 5, 0.1), 0.6, 1.2, 1), 0.9],
      [grow(cry(next, 0.9, path([0, 196], [0.9, 392]), path([0, 500], [0.9, 1500]), { wave: 'sine', breath: 0.12 }), 0.8), 0.5, 0.1],
      [plop(260, 0.16), 1, 0.95]),
  },
  furnaceCloses: {
    gain: 1, room: 0.35,
    make: (next) => layers(1.3,
      [plop(170, 0.2), 1],
      [ease(singing(622, 1.1), 0.01, 0.4), 0.8, 0.06],
      [ease(singing(932, 0.9), 0.04, 0.3), 0.4, 0.14],
      [swish(next, 0.4, 600, 1900, 0.7), 0.5]),
  },
  // ticking, the way a pane does before winter
  furnaceCools: {
    gain: -1, room: 0.3,
    make: (next) => layers(1.2,
      [series(1.1, pace(9, 0.19, 0.84), (i) => clang(2100 + i * 130, [[1, 1, 0.05], [1.52, 0.6, 0.04], [2.6, 0.3, 0.02]], 0.08), (i) => 0.5 + i * 0.06), 1],
      [ease(singing(1244, 1), 0.3, 0.3), 0.4],
      [hiss(next, 'band', path([0, 5200], [1, 2600]), 1.1, { q: 1.4, attack: 0.3 }), 0.35]),
  },
  furnaceSnaps: {
    gain: 4, room: 0.2,
    make: (next) => layers(1.1,
      [thud(240, 82, 0.2), 1.2],
      [smash(next, 0.9, { low: 2300, high: 7000, count: 40 }), 1],
      [clang(1560, [[1, 0.8, 0.3], [1.41, 0.6, 0.2], [2.8, 0.4, 0.1]], 0.35), 0.5],
      [hiss(next, 'band', path([0, 3200], [0.6, 1200]), 0.6, { q: 0.9 }), 0.5]),
  },
  // warm glass, and somebody steps out of it
  furnaceShatters: {
    gain: 3, room: 0.3,
    make: (next) => layers(1.6,
      [plop(210, 0.16), 1],
      [smash(next, 1, { low: 1300, high: 5200, count: 34 }), 0.9, 0.02],
      [boom(next, 0.5, { from: 160, to: 58, dirt: 0.5 }), 0.7],
      [relief(next), 1.1, 0.14]),
  },
  // the longest breath in the world
  furnaceBreathesOut: {
    gain: 1, room: 0.5,
    make: (next) => layers(2.8,
      [swell(gale(next, 2.7, path([0, 620], [0.8, 420], [2.7, 130]), 2.4, 0.12), 0.5, 1.2, 1.1), 1.2],
      [ease(cry(next, 2.5, path([0, 98], [0.5, 110], [2.5, 41]), path([0, 700], [2.5, 180]), { breath: 0.7, rough: 0.3, rate: 13 }), 0.2, 1.1), 0.9],
      [under(2.7, path([0, 48], [2.7, 27]), 1.2), 0.6],
      [series(2.4, [0.5, 0.95, 1.5, 2.05], (i) => ease(singing([622, 830, 740, 932][i]!, 0.5), 0.02, 0.2)), 0.2],
      [sizzle(next, 2.2, 3400), 0.12, 0.6]),
  },
}

function chimes(next: Random) {
  return tune(next, chime(0.8), 'e6 b5 g5', [0, 0.17, 0.4], 0.2, 1.1, (i) => 0.8 - i * 0.2)
}
