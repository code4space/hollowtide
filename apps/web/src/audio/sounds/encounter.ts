import { add, drive, envelope, filter, gainCurve, noise, osc, seconds, TAU, type Random } from '../engine/dsp.ts'
import { chime, choir, flute, glass, handBell, marimba, pad, towerBell } from '../engine/instruments.ts'
import type { SoundName } from '../names.ts'
import type { Recipe } from './cook.ts'
import { bubbles, clang, harp, hiss, layers, path, reversed, run, scatter, swell, sweep, thud } from './kit.ts'

/** Dry stalks brushing past, thickest in the middle. */
function rustle(next: Random, count: number, length: number, low: number, high: number) {
  const out = seconds(length)
  for (let i = 0; i < count; i++) {
    const at = ((i + next()) / count) * (length - 0.1)
    const stalk = hiss(next, 'band', low * (high / low) ** next(), 0.03 + next() * 0.06, { q: 2, attack: 0.006 })
    add(out, stalk, Math.sin((Math.PI * (at + 0.03)) / length) * (0.15 + next() ** 2), at)
  }
  return out
}

/** Strings climb a fifth and shake faster. */
function strain(length: number) {
  const out = seconds(length)
  const lift = path([0, 0.667], [length, 1])
  for (const [freq, gain] of [[220, 0.9], [221.3, 0.7], [330, 0.7], [440, 0.5], [495, 0.35]] as const) osc(out, 'saw', freq, gain, 0, lift)
  filter(out, 'low', path([0, 320], [length, 2600]), 0.9)
  return gainCurve(out, (t) => 1 - (0.1 + 0.35 * (t / length)) * (0.5 + 0.5 * Math.sin(TAU * (4 * t + 1.9 * t * t))))
}

const GONG = [
  [1, 0.9, 2.2], [1.006, 0.5, 2], [1.48, 0.5, 1.9], [2.02, 0.6, 2], [2.71, 0.7, 1.7], [2.73, 0.5, 1.7], [3.36, 0.5, 1.4],
] as const
const GONG_BLOOM = [[3.38, 0.4, 1.5], [4.13, 0.6, 1.3], [5.2, 0.5, 1.1], [6.6, 0.35, 0.8], [8.1, 0.2, 0.6]] as const

function groan(next: Random, length: number) {
  const pitch = path([0, 58], [1.2, 88], [2.1, 70], [length, 50])
  const raw = osc(seconds(length), 'saw', 88, 1, 0, (t) => pitch(t) / 88)
  noise(raw, 0.12, next)
  gainCurve(raw, (t) => 0.6 + 0.4 * Math.sin(TAU * (7 * t + 0.8 * Math.sin(TAU * 0.9 * t))))
  const out = seconds(length)
  for (const [center, gain, q] of [[210, 0.8, 3], [430, 1.3, 4], [780, 0.8, 5]] as const) add(out, filter(raw.slice(), 'band', center, q), gain)
  return out
}

/** Stone gives way in small steps. */
function creaks(next: Random, count: number, length: number) {
  const out = seconds(length)
  for (let i = 0; i < count; i++) {
    const at = (length - 0.2) * ((i + next() * 0.9) / count)
    add(out, clang(170 + next() * 90, [[1, 1, 0.16], [1.7, 0.7, 0.11], [2.9, 0.4, 0.07]], 0.2, 0.004), 0.4 + next() * 0.6, at)
  }
  return out
}

/** Held light sliding down as it vanishes. */
function swallowed(length: number) {
  const fall = path([0, 1], [length * 0.55, 0.82], [length, 0.24])
  const out = seconds(length)
  for (const [freq, gain] of [[294, 0.8], [440, 0.6], [442, 0.4], [587, 0.5], [880, 0.25]] as const) osc(out, 'triangle', freq, gain, 0, fall)
  return out
}

export const encounter = {
  summon: {
    gain: -4, room: 0.22,
    make: (next) => layers(0.88,
      [thud(190, 92, 0.2), 0.9],
      [clang(147, [[1, 1, 0.24], [2.74, 0.55, 0.13], [5.1, 0.25, 0.05]], 0.3), 0.8],
      [hiss(next, 'band', 1500, 0.02), 0.5],
      [swell(hiss(next, 'band', path([0, 420], [0.62, 1900]), 0.68, { q: 1.3, hold: 0.68 }), 0.6, 1.6), 1.3, 0.18],
      [reversed(run(next, harp(), 'd4+a4+d5', 0, 0.1, 0.62)), 0.4, 0.18]),
  },
  reeds: {
    gain: -9,
    make: (next) => layers(0.85,
      [rustle(next, 17, 0.84, 650, 2400)],
      [swell(hiss(next, 'band', path([0, 500], [0.35, 1000], [0.85, 600]), 0.85, { hold: 0.85 }), 0.32, 1.3), 0.12],
      [swell(hiss(next, 'low', 300, 0.8, { hold: 0.8 }), 0.3), 0.25]),
  },
  climb: {
    gain: -5.5, room: 0.2,
    make: (next) => layers(0.45,
      [clang(587.3, [[1, 1, 0.6], [1.003, 0.4, 0.6], [2, 0.35, 0.35], [3.01, 0.12, 0.2]], 0.45, 0.014), 0.4],
      [envelope(run(next, harp(), 'd5', 0, 0.1, 0.4), 0.4, { attack: 0.01, release: 0.1 }), 0.6]),
  },
  riser: {
    gain: -3, room: 0.2,
    make: (next) => layers(2.5,
      [swell(strain(2.5), 2.42, 1.7), 0.5],
      [swell(hiss(next, 'band', path([0, 300], [2.5, 2400]), 2.5, { q: 1.4, hold: 2.5 }), 2.42, 2.4), 0.9]),
  },

  omenRare: {
    gain: -6.5, room: 0.45,
    make: (next) => layers(1.1,
      [run(next, glass(0.05), 'a5 e5 d5', 0.17, 0.2, 1.1), 0.75],
      [swell(run(next, pad(1000, 0.2), 'd3+a3+d4', 0, 0.7, 1.1), 0.4, 1), 0.6],
      [swell(hiss(next, 'band', path([0, 1500], [1, 360]), 1.05, { q: 1.2, hold: 1.05 }), 0.2, 1), 0.5]),
  },
  omenEpic: {
    gain: -3.5, room: 0.4,
    make: (next) => layers(1.95,
      [clang(110, GONG, 1.95, 0.02), 0.32],
      [clang(110, GONG_BLOOM, 1.95, 0.3), 0.75],
      [thud(120, 62, 0.4), 0.25],
      [swell(hiss(next, 'band', path([0, 330], [0.9, 680], [1.9, 350]), 1.95, { q: 7, hold: 1.95 }), 0.95, 1.2), 2.2],
      [swell(hiss(next, 'band', path([0, 660], [1.1, 1300], [1.9, 700]), 1.95, { q: 8, hold: 1.95 }), 1.15, 1.4), 1.2]),
  },
  omenLegend: {
    gain: -4, room: 0.6, hall: 1,
    make: (next) => layers(2.35,
      [filter(run(next, towerBell(0.7), 'd4', 0, 0, 2.3), 'low', 2200)],
      [swell(run(next, choir('oo', 0.5), 'd4+a4+d5', 0, 2.3, 2.3), 1.3, 1.2), 0.55],
      [swell(run(next, choir('ah', 0.5), 'a4+d5', 0, 2.3, 2.3), 1.5, 2), 0.3],
      [swell(osc(seconds(2.2), 'triangle', 220, 0.5, 0, path([0, 1], [2.2, 0.5])), 0.7, 1), 0.22],
      [run(next, chime(1), 'a6 e6 d7', 0.31, 0, 1), 0.2, 1.2]),
  },
  omenLast: {
    gain: -5,
    make: (next) => layers(1.1,
      [swell(swallowed(0.95), 0.82, 0.8), 0.32],
      [swell(hiss(next, 'band', path([0, 2800], [0.9, 170]), 0.95, { q: 1.1, hold: 0.95 }), 0.82, 1.3), 1.2]),
  },

  heart: {
    gain: -3,
    make: () => layers(0.7,
      [filter(drive(thud(130, 66, 0.26), 4), 'low', 900)],
      [drive(sweep('triangle', 400, 205, 0.15, 0.006), 2), 1.3],
      [filter(drive(thud(145, 74, 0.22), 4), 'low', 900), 0.7, 0.27],
      [drive(sweep('triangle', 430, 225, 0.13, 0.006), 2), 0.95, 0.27]),
  },
  breath: {
    gain: -4, room: 0.8, hall: 0.8,
    make: (next) => filter(layers(2.65,
      [swell(hiss(next, 'low', path([0, 200], [1.3, 800], [2.6, 200]), 2.65, { hold: 2.65 }), 1.25, 1.5), 0.5],
      [swell(groan(next, 2.65), 1.35, 1.5), 2.2],
      [creaks(next, 9, 1.3), 0.35, 0.45],
      [swell(osc(seconds(2.5), 'triangle', 233, 0.5, 0, path([0, 0.6], [1.2, 1], [2.5, 0.63])), 1.2, 2), 0.7, 0.1]), 'low', 1700),
  },
  drop: {
    gain: -4.5, room: 0.7, hall: 1,
    make: (next) => layers(1.35,
      [envelope(osc(seconds(0.2), 'sine', 1175, 1, 0, path([0, 0.5], [0.05, 1], [0.2, 1.04])), 0.012, { attack: 0.002, release: 0.2 })],
      [envelope(osc(seconds(0.12), 'sine', 1568, 1, 0, path([0, 0.55], [0.04, 1])), 0.008, { attack: 0.002, release: 0.11 }), 0.3, 0.13],
      [hiss(next, 'band', 2600, 0.012), 0.3],
      [thud(260, 170, 0.12), 0.3],
      [clang(587.3, [[1, 1, 1.6], [1.004, 0.6, 1.5], [1.5, 0.3, 1.2], [2, 0.25, 0.9]], 1.3, 0.05), 0.07, 0.02]),
  },

  helloPlain: {
    gain: -8, room: 0.1,
    make: (next) => layers(0.42, [run(next, marimba(0.7), 'a4 d5', 0.1, 0, 0.42)], [run(next, harp(), 'd4', 0, 0.2, 0.42), 0.4]),
  },
  helloFine: {
    gain: -7, room: 0.2,
    make: (next) => layers(0.75,
      [run(next, marimba(0.8), 'd4+d5 g5 a5', 0.11, 0, 0.7)],
      [run(next, flute(0.12), 'd5 g5', 0.11, 0.09, 0.4), 0.35],
      [run(next, flute(0.12), 'a5', 0, 0.3, 0.5), 0.4, 0.22],
      [run(next, harp(), 'd4+a4', 0, 0.4, 0.7), 0.5, 0.22]),
  },

  quake: {
    gain: 0.5, room: 0.18,
    make: (next) => layers(0.9,
      [drive(thud(150, 38, 0.6), 2.4), 0.85],
      [drive(thud(340, 105, 0.2), 3), 0.8],
      [hiss(next, 'band', path([0, 1100], [0.35, 320]), 0.45, { q: 0.7 }), 2.4],
      [hiss(next, 'low', 220, 0.85, { attack: 0.03, hold: 0.2 }), 1.6],
      [scatter(next, 18, 0.7, 380, 1500, 0.05), 0.6, 0.12]),
  },
  airStep: {
    gain: -4.5, room: 0.5,
    make: (next) => layers(0.65,
      [thud(250, 180, 0.07), 0.2],
      [gainCurve(clang(880, [[1, 1, 0.8], [1.006, 0.6, 0.8], [1.498, 0.5, 0.7], [2.01, 0.2, 0.4]], 0.65, 0.014), (t) => 0.7 + 0.3 * Math.cos(TAU * (9 - 5 * t) * t)), 0.4],
      [hiss(next, 'band', path([0, 1300], [0.3, 2300]), 0.4, { q: 1.5, attack: 0.09 }), 0.3]),
  },

  boardWood: {
    gain: -5,
    make: (next) => layers(0.25,
      [clang(247, [[1, 0.8, 0.15], [2.63, 0.9, 0.09], [4.9, 0.5, 0.04]], 0.22)],
      [thud(180, 100, 0.12), 0.5],
      [hiss(next, 'band', 1000, 0.04), 1.4],
      [clang(311, [[1, 0.8, 0.12], [2.63, 0.9, 0.07], [4.9, 0.4, 0.035]], 0.17), 0.45, 0.075]),
  },
  boardNight: {
    gain: -4, room: 0.12,
    make: () => layers(0.35,
      [thud(220, 130, 0.09), 0.35],
      [clang(440, [[1, 1, 0.42], [2.32, 0.6, 0.3], [4.25, 0.25, 0.16], [6.6, 0.07, 0.07]], 0.34, 0.002), 0.6],
      [clang(587.3, [[1, 1, 0.3], [2.32, 0.5, 0.2], [4.25, 0.2, 0.1]], 0.26, 0.002), 0.3, 0.09]),
  },
  boardBrass: {
    gain: -3, room: 0.16,
    make: (next) => layers(0.5,
      [thud(180, 85, 0.16), 0.6],
      [hiss(next, 'band', 1300, 0.03), 0.6],
      [clang(293.7, [[1, 0.7, 0.8], [1.5, 0.6, 0.75], [2, 0.7, 0.7], [2.76, 0.6, 0.55], [4.07, 0.35, 0.35], [5.4, 0.16, 0.2]], 0.5), 0.5],
      [clang(440, [[1, 0.7, 0.35], [2.76, 0.5, 0.25], [4.07, 0.25, 0.14]], 0.38), 0.25, 0.1]),
  },
  boardTide: {
    gain: -1.5, room: 0.3,
    make: (next) => layers(0.8,
      [drive(thud(160, 50, 0.4), 2), 0.8],
      [hiss(next, 'low', path([0, 2000], [0.12, 1000], [0.7, 300]), 0.7, { attack: 0.006 }), 1.7],
      [clang(146.8, [[1, 0.7, 0.9], [1.5, 0.6, 0.9], [2.01, 0.9, 0.9], [3.02, 0.8, 0.75], [4.05, 0.5, 0.5], [6.1, 0.2, 0.3]], 0.8, 0.008), 0.5],
      [bubbles(next, 6, 0.6, 260, 700), 0.8, 0.12]),
  },

  starFly: {
    gain: -9, room: 0.3,
    make: (next) => layers(0.78,
      [swell(run(next, chime(0.35), 'd5 a5 e5 b5 f#5 d6 a5 e6 b5 f#6 d6 a6', 0.048, 0, 0.72), 0.5, 1), 0.8],
      [swell(hiss(next, 'band', path([0, 700], [0.6, 2300]), 0.66, { q: 2.2, hold: 0.66 }), 0.5, 1.4), 0.5],
      [run(next, handBell(0.5), 'd6', 0, 0, 0.2), 0.7, 0.58]),
  },
  shards: {
    gain: -9, room: 0.15,
    make: (next) => {
      const out = layers(0.55, [thud(260, 180, 0.05), 0.1])
      for (const at of [0, 0.07, 0.12, 0.2, 0.25, 0.36]) {
        add(out, clang(1050 + next() * 1100, [[1, 1, 0.2], [2.32, 0.35, 0.1], [3.9, 0.12, 0.05]], 0.19), 0.15 + next() * 0.2, at)
      }
      return out
    },
  },
} satisfies Partial<Record<SoundName, Recipe>>
