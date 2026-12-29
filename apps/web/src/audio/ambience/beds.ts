import { envelope, filter, noise, osc, ring, seconds, type Random } from '../engine/dsp.ts'
import { drop, frog } from '../engine/drums.ts'
import type { Scene } from '../names.ts'
import { hiss, path, scatter, sweep } from '../sounds/kit.ts'
import type { Air, Bed, Drone, Grains } from './loop.ts'

const air = (tone: Air['tone'], gain: number, change: Partial<Air> = {}): Air => ({ mode: 'band', tone, q: 0.7, cycles: [2, 3], depth: 0.6, gain, ...change })
const drone = (notes: number[], gain: number, change: Partial<Drone> = {}): Drone => ({ notes, wave: 'sine', cycles: [1, 2], depth: 0.5, gain, ...change })
const grains = (count: number, gain: number, make: Grains['make']): Grains => ({ count, gain, make })

const lap = (next: Random) => hiss(next, 'band', path([0, 380 + next() * 200], [0.12, 900], [0.4, 420]), 0.42, { q: 1.2, attack: 0.12 })
const rustle = (next: Random) => hiss(next, 'band', 2100 + next() * 1400, 0.12 + next() * 0.16, { q: 0.8, attack: 0.05 })
const crack = (next: Random) => ring(seconds(0.03), 700 + next() * 2600, 1, 0.012 + next() * 0.02)
const water = (next: Random) => drop().play({ freq: 420 + next() * 900, gate: 0, random: next })
const croaks = (next: Random) => frog(3 + Math.floor(next() * 4)).play({ freq: 380 + next() * 420, gate: 0, random: next })

/** A short run of dry pulses. */
function cricket(next: Random) {
  const out = seconds(0.5)
  const freq = 2700 + next() * 900
  for (let i = 0; i < 9; i++) ring(out, freq, Math.sin((Math.PI * (i + 1)) / 10), 0.035, i * 0.048)
  return out
}

/** A word nobody can make out. */
function mutter(next: Random) {
  const length = 0.16 + next() * 0.28
  const voice = osc(seconds(length), 'saw', 115 + next() * 130, 0.8, next(), (t) => 1 + 0.12 * Math.sin((Math.PI * t) / length) - 0.1 * (t / length))
  noise(voice, 0.12, next)
  filter(voice, 'band', path([0, 380 + next() * 300], [length * 0.5, 600 + next() * 700], [length, 420]), 2)
  return envelope(voice, length * 0.6, { attack: 0.04, release: length * 0.4 })
}

function cry(next: Random) {
  const top = 1000 + next() * 500
  return sweep('triangle', top, top * 0.62, 0.22 + next() * 0.14, 0.05)
}

const twinkle = (next: Random) => ring(seconds(0.7), 1900 + next() * 2300, 1, 0.5)

/** Two loops for each place. Their lengths never line up for long. */
export const beds: Record<Scene, readonly [Bed, Bed]> = {
  harbor: [
    { seconds: 13, airs: [air([240, 900], 1, { mode: 'low', cycles: [2] })], grains: [grains(34, 0.5, lap)] },
    { seconds: 9.4, airs: [air([420, 1100], 0.7, { cycles: [1, 2], depth: 0.8 })], grains: [grains(5, 0.14, water)] },
  ],
  cove: [
    { seconds: 14, airs: [air([200, 620], 0.9, { mode: 'low', cycles: [2], depth: 0.75 })], grains: [grains(14, 0.35, lap)] },
    { seconds: 9.9, airs: [air([900, 1900], 0.22, { cycles: [1, 2], depth: 0.8 })], grains: [grains(16, 0.12, rustle)] },
  ],
  drybell: [
    { seconds: 13, airs: [air([420, 980], 1, { q: 1.6, cycles: [1, 3], depth: 0.75 }), air([2600, 3900], 0.16, { cycles: [2, 5], depth: 0.9 })] },
    { seconds: 9.2, airs: [air([260, 520], 0.8, { q: 1.1, cycles: [1, 2] })], drones: [drone([146.8, 220], 0.02, { depth: 0.9 })] },
  ],
  lanternmire: [
    { seconds: 14, airs: [air([260, 620], 0.6, { mode: 'low', cycles: [1, 2], depth: 0.4 })], grains: [grains(26, 0.05, cricket), grains(4, 0.1, croaks)] },
    { seconds: 9.7, drones: [drone([138.6, 207.6], 0.03)], grains: [grains(15, 0.045, cricket), grains(3, 0.16, water)] },
  ],
  kiln: [
    { seconds: 12, airs: [air([90, 260], 1.4, { mode: 'low', cycles: [2, 3], depth: 0.45 }), air([700, 1500], 0.12, { cycles: [3, 4], depth: 0.8 })], grains: [grains(70, 0.35, crack)] },
    { seconds: 8.6, airs: [air([240, 480], 0.5, { cycles: [2, 3] })], drones: [drone([73.4, 110.2], 0.09, { wave: 'triangle' })], grains: [grains(28, 0.25, crack)] },
  ],
  vane: [
    { seconds: 13, airs: [air([620, 1450], 1, { q: 5, cycles: [2, 3], depth: 0.85 }), air([300, 700], 0.6, { cycles: [1, 3] })] },
    { seconds: 9.3, airs: [air([950, 2100], 0.5, { q: 7, cycles: [1, 2], depth: 0.95 }), air([400, 900], 0.5, { q: 1.4, cycles: [2, 3] })] },
  ],
  stillwater: [
    { seconds: 14, airs: [air([110, 190], 0.5, { mode: 'low', cycles: [1], depth: 0.5 })], drones: [drone([164.8, 220.6, 329.6], 0.07, { cycles: [1, 3] })] },
    { seconds: 10.3, drones: [drone([247, 329.6, 494], 0.035, { depth: 0.95, cycles: [1, 2] })], grains: [grains(3, 0.05, twinkle)] },
  ],
  tower: [
    { seconds: 13, airs: [air([170, 360], 1, { q: 2.4, cycles: [1, 2], depth: 0.7 }), air([700, 1100], 0.12, { q: 4, cycles: [2, 3], depth: 0.9 })] },
    { seconds: 8.9, airs: [air([240, 420], 0.4, { q: 3, cycles: [1, 2] })], drones: [drone([147, 196], 0.05, { wave: 'triangle', depth: 0.7 })] },
  ],
  // The floor of the sea, with nobody's lamp on it
  undertow: [
    { seconds: 14, airs: [air([70, 170], 1.2, { mode: 'low', cycles: [1, 2], depth: 0.5 })], drones: [drone([55, 82.4], 0.08, { wave: 'triangle', cycles: [1] })], grains: [grains(5, 0.12, water)] },
    { seconds: 9.3, airs: [air([190, 420], 0.35, { q: 2.2, cycles: [1, 2], depth: 0.8 })], drones: [drone([110, 164.8], 0.03, { depth: 0.9 })] },
  ],
  // Water that has to go through the race
  mill: [
    { seconds: 13, airs: [air([210, 640], 0.8, { mode: 'low', cycles: [1, 2], depth: 0.4 })], grains: [grains(30, 0.35, lap), grains(9, 0.16, water)] },
    { seconds: 9.6, airs: [air([480, 950], 0.3, { q: 1.1, cycles: [1, 3], depth: 0.6 })], grains: [grains(11, 0.2, water), grains(5, 0.07, rustle)] },
  ],
  // One low ceiling of water, and lamps that keep it warm
  stair: [
    { seconds: 14, airs: [air([80, 210], 0.9, { mode: 'low', cycles: [1, 2], depth: 0.45 })], drones: [drone([92.5, 123.5], 0.05, { wave: 'triangle', cycles: [1] })], grains: [grains(3, 0.16, water)] },
    { seconds: 9.7, airs: [air([240, 460], 0.25, { q: 1.4, cycles: [1, 3], depth: 0.7 })], drones: [drone([185, 293.7], 0.03, { depth: 0.8, cycles: [1, 2] })], grains: [grains(9, 0.06, lap)] },
  ],
  // High up. The wind goes round the brass, and the brass answers
  orrery: [
    { seconds: 13, airs: [air([420, 880], 0.9, { q: 6, cycles: [1, 2], depth: 0.85 }), air([180, 420], 0.7, { mode: 'low', cycles: [2, 3], depth: 0.6 })] },
    { seconds: 9.2, airs: [air([700, 1300], 0.35, { q: 7, cycles: [1, 3], depth: 0.95 })], drones: [drone([164.8, 246.9, 330.2], 0.04, { depth: 0.9, cycles: [1, 2] })], grains: [grains(3, 0.02, twinkle)] },
  ],

  lanternNight: [
    { seconds: 12, drones: [drone([196, 293.7, 392], 0.045, { depth: 0.8, cycles: [1, 2] })], grains: [grains(20, 0.04, cricket)] },
    { seconds: 8.3, airs: [air([500, 900], 0.1, { depth: 0.5 })], grains: [grains(6, 0.035, twinkle), grains(9, 0.03, cricket)] },
  ],
  gullRaid: [
    { seconds: 11, airs: [air([500, 1200], 0.3)], grains: [grains(30, 0.12, cry), grains(18, 0.2, rustle)] },
    { seconds: 7.6, airs: [air([300, 700], 0.3)], grains: [grains(17, 0.09, cry)] },
  ],
  fogBell: [
    { seconds: 14, airs: [air([130, 260], 1, { mode: 'low', cycles: [1], depth: 0.35 }), air([340, 560], 0.35, { q: 1.6, cycles: [1, 2] })] },
    { seconds: 9.9, airs: [air([200, 380], 0.6, { cycles: [1, 2] })], drones: [drone([130.8, 196.2], 0.05, { depth: 0.9 })], grains: [grains(3, 0.12, water)] },
  ],
  marketDay: [
    { seconds: 12, airs: [air([350, 700], 0.18)], grains: [grains(90, 0.3, mutter)] },
    { seconds: 8.7, airs: [air([500, 900], 0.12)], grains: [grains(52, 0.25, mutter), grains(4, 0.05, twinkle)] },
  ],
  fallingStars: [
    { seconds: 12, drones: [drone([392.4, 588], 0.03, { depth: 0.9, cycles: [1, 2] })], grains: [grains(26, 0.05, twinkle)] },
    { seconds: 8.1, airs: [air([1800, 3000], 0.05, { depth: 0.9 })], grains: [grains(15, 0.05, twinkle), grains(3, 0.05, (next) => scatter(next, 14, 0.9, 1700, 4200, 0.2))] },
  ],
}
