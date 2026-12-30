import type { Syllable } from './voice.ts'

/** A family of noises an animal can make, bent to fit by `change`. */
const kind = (base: Syllable) => (change?: Partial<Syllable>): Syllable => ({ ...base, ...change })

// bright and small
export const peep = kind({ length: 0.07, glide: [2, 0], swell: [1, 0.8, 0] })
export const chirp = kind({ length: 0.09, glide: [0, 4, 9], swell: [0.4, 1, 0] })
export const tweet = kind({ length: 0.12, glide: [7, 0, 5], swell: [0.7, 1, 0] })
export const squeak = kind({ length: 0.09, glide: [0, 9, 6], swell: [0.5, 1, 0] })
export const whistle = kind({ length: 0.35, glide: [-2, 0, 0], swell: [0, 1, 1, 0], wave: 'sine', wobble: [6, 0.35] })
export const trill = kind({ length: 0.3, glide: [0, 1], swell: [0.4, 1, 0.8, 0], wobble: [22, 1.5, 'trill'] })
export const blip = kind({ length: 0.16, glide: [0, 4, 7, 12], swell: [1, 0.9, 0], stepped: true })

// from the chest
export const yip = kind({ length: 0.1, glide: [7, 2, -3], swell: [1, 0.9, 0], mouth: [1.4, 1.6, 0.7], breath: 0.08 })
export const bark = kind({ length: 0.16, glide: [5, 1, -6], swell: [1, 0.8, 0], mouth: [1.3, 1.2, 0.5], breath: 0.25 })
export const grunt = kind({ length: 0.18, glide: [0, -3], swell: [0.8, 1, 0], mouth: [0.9, 0.5], breath: 0.3, flutter: [38, 0.5, 0.2] })
export const growl = kind({ length: 0.5, glide: [0, 1, -3], swell: [0, 1, 0.8, 0], mouth: [0.6, 0.9, 0.5], breath: 0.3, flutter: [34, 0.75, 0.3] })
export const bleat = kind({ length: 0.34, glide: [2, 1, -3], swell: [0.6, 1, 0.8, 0], mouth: [0.8, 1.3, 1], wobble: [11, 1.2], flutter: [11, 0.5] })
export const moo = kind({ length: 0.6, glide: [-4, 0, 0, -5], swell: [0, 1, 0.9, 0], mouth: [0.4, 0.9, 1, 0.4] })
export const howl = kind({ length: 0.9, glide: [-7, 0, 1, 0, -6], swell: [0, 0.8, 1, 0.8, 0], mouth: [0.5, 0.8, 0.8, 0.5], wobble: [5, 0.3] })
export const meow = kind({ length: 0.42, glide: [-3, 4, 2, -4], swell: [0, 1, 0.8, 0], mouth: [0.6, 1.7, 1.2, 0.5] })
export const laugh = kind({ length: 0.075, glide: [3, 0], swell: [1, 0.7, 0], mouth: [1.2, 0.8], breath: 0.15 })
export const croak = kind({ length: 0.26, glide: [0, 2], swell: [0.3, 1, 0.8, 0], mouth: [0.7, 1.3], flutter: [30, 0.95] })

// long and soft
export const hum = kind({ length: 0.45, glide: [0, 0.5, 0], swell: [0, 1, 1, 0], wobble: [5, 0.2] })
export const hoot = kind({ length: 0.24, glide: [-1, 1, 0], swell: [0, 1, 0.9, 0], mouth: [0.5, 0.6, 0.4] })
export const purr = kind({ length: 0.7, glide: [0, 1, 0], swell: [0, 1, 1, 0], mouth: [0.5, 0.6, 0.5], breath: 0.4, flutter: [23, 0.9, 0.1] })
export const yawn = kind({ length: 0.85, glide: [0, 6, -8], swell: [0, 1, 0.7, 0], mouth: [0.4, 1.5, 0.4], breath: 0.15 })
export const sigh = kind({ length: 0.5, glide: [3, -5], swell: [0, 1, 0], mouth: [1.1, 0.5], breath: 0.6 })
export const honk = kind({ length: 0.22, glide: [0, 1, -1], swell: [0.9, 1, 0], mouth: [1, 1.2, 1] })
export const toot = kind({ length: 0.28, glide: [-3, 0, 0], swell: [0.3, 1, 0.9, 0], mouth: [0.5, 1.5, 1.2] })

// wet
export const gurgle = kind({ length: 0.4, glide: [0, 3, -2], swell: [0.4, 1, 0], wobble: [13, 5, 'loose'] })
export const bubble = kind({ length: 0.06, glide: [0, 12], swell: [0.5, 1, 0], wave: 'sine' })
export const drip = kind({ length: 0.09, glide: [-4, 5, 7], swell: [1, 0.5, 0], wave: 'sine' })
export const munch = kind({ length: 0.08, glide: [0], swell: [1, 0.6, 0], wave: 'air', mouth: [1.8, 0.5], flutter: [60, 0.6, 0.8] })
export const throb = kind({ length: 0.15, glide: [5, 0, -3], swell: [0.3, 1, 0], mouth: [0.7, 0.35] })

// made of things
export const tick = kind({ length: 0.018, glide: [12, 0], swell: [1, 0], step: 0.05 })
export const knock = kind({ length: 0.07, glide: [6, 0, -1], swell: [1], ring: true })
export const ding = kind({ length: 0.7, glide: [0], swell: [1], ring: true, step: 0.16, wave: { ratio: 3.51, index: 1.6 } })
export const clang = kind({ length: 0.8, glide: [0], swell: [1], ring: true, step: 0.3, wave: { ratio: 1.41, index: 3 } })
export const pluck = kind({ length: 0.35, glide: [0], swell: [1], ring: true, step: 0.11 })
export const thump = kind({ length: 0.16, glide: [14, 0, -4], swell: [1], ring: true, wave: 'sine' })
export const puff = kind({ length: 0.2, glide: [0], swell: [0.3, 1, 0], wave: 'air', mouth: [0.7, 1.6] })
export const crackle = kind({ length: 0.35, glide: [0], swell: [0.7, 1, 0], wave: 'air', mouth: [2, 2.4], flutter: [45, 1, 1] })
export const whoosh = kind({ length: 0.45, glide: [0], swell: [0, 1, 0], wave: 'air', mouth: [0.5, 1.8, 0.6] })
export const creak = kind({ length: 0.4, glide: [0, 4, 1, 6], swell: [0.3, 1, 0.6, 0], flutter: [26, 0.9, 0.5] })
export const zap = kind({ length: 0.12, glide: [26, 5, 0], swell: [1, 0.7, 0] })
export const rise = kind({ length: 0.28, glide: [0, 19], swell: [0.4, 1, 0] })
